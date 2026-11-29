import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import "./mobile-navigation.css";

const desktop = "(min-width: 48rem)";
const reducedMotion = "(prefers-reduced-motion: reduce)";
const drawerEase = "cubic-bezier(0.32, 0.72, 0, 1)";
const opacityEase = "cubic-bezier(0.23, 1, 0.32, 1)";

export type NavigationLinks = readonly (readonly [page: string, href: string, label: string])[];

export function NavigationLinks({ links, page, onSelect }: {
  links: NavigationLinks;
  page: string;
  onSelect?: (event: MouseEvent<HTMLAnchorElement>) => void;
}) {
  return links.map(([key, href, label]) => (
    <a key={key} href={href} aria-current={page === key ? "page" : undefined} onClick={onSelect}>
      {label}
    </a>
  ));
}

export function MobileNavigation({ links, page }: { links: NavigationLinks; page: string }) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const animations = useRef<Animation[]>([]);
  const closing = useRef(false);
  const [open, setOpen] = useState(false);

  function cancelAnimations() {
    animations.current.forEach((animation) => animation.cancel());
    animations.current = [];
  }

  useEffect(() => {
    const node = dialog.current;
    const desktopQuery = window.matchMedia(desktop);
    const closeOnDesktop = () => { if (desktopQuery.matches) node?.close(); };
    const closeOnNavigation = () => { if (node?.open) node.close(); };
    desktopQuery.addEventListener("change", closeOnDesktop);
    window.addEventListener("hashchange", closeOnNavigation);
    return () => {
      desktopQuery.removeEventListener("change", closeOnDesktop);
      window.removeEventListener("hashchange", closeOnNavigation);
      cancelAnimations();
    };
  }, []);

  function openMenu(event: MouseEvent<HTMLButtonElement>) {
    const node = dialog.current;
    const sheet = panel.current;
    const background = scrim.current;
    if (!node || !sheet || !background || node.open) return;

    cancelAnimations();
    closing.current = false;
    node.showModal();
    setOpen(true);
    if (event.detail === 0) return;

    const reduce = window.matchMedia(reducedMotion).matches;
    animations.current = [
      reduce
        ? sheet.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: opacityEase })
        : sheet.animate([{ transform: "translateY(100%)" }, { transform: "translateY(0)" }], { duration: 320, easing: drawerEase }),
      background.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: opacityEase }),
    ];
  }

  function dismiss(animate: boolean) {
    const node = dialog.current;
    const sheet = panel.current;
    const background = scrim.current;
    if (!node?.open || !sheet || !background) return;
    if (!animate) {
      node.close();
      return;
    }
    if (closing.current) return;

    const reduce = window.matchMedia(reducedMotion).matches;
    const current = getComputedStyle(sheet);
    const from = reduce ? { opacity: current.opacity } : { transform: current.transform };
    const to = reduce ? { opacity: 0 } : { transform: "translateY(100%)" };
    const scrimOpacity = getComputedStyle(background).opacity;
    cancelAnimations();
    closing.current = true;
    const exit = sheet.animate([from, to], { duration: reduce ? 120 : 230, easing: drawerEase, fill: "forwards" });
    animations.current = [
      exit,
      background.animate([{ opacity: scrimOpacity }, { opacity: 0 }], { duration: 170, easing: opacityEase, fill: "forwards" }),
    ];
    exit.onfinish = () => { if (node.open) node.close(); };
  }

  return (
    <>
      <button className="mobile-navigation-toggle" type="button" aria-label="Open navigation" aria-haspopup="dialog"
        aria-expanded={open} aria-controls={id} onClick={openMenu}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>
      <dialog id={id} ref={dialog} className="mobile-navigation-dialog" aria-labelledby={`${id}-title`} data-lenis-prevent
        onClick={(event) => { if (event.target === event.currentTarget) dismiss(true); }}
        onCancel={(event) => { event.preventDefault(); dismiss(false); }}
        onClose={(event) => {
          if (event.currentTarget.open) return;
          cancelAnimations();
          closing.current = false;
          setOpen(false);
        }}>
        <div className="mobile-navigation-scrim" ref={scrim} aria-hidden="true" />
        <div className="mobile-navigation-sheet" ref={panel}>
          <div className="mobile-navigation-heading">
            <h2 id={`${id}-title`}>Navigation</h2>
            <button className="mobile-navigation-close" type="button" aria-label="Close navigation"
              onClick={(event) => dismiss(event.detail !== 0)}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
          <nav aria-label="Mobile navigation">
            <NavigationLinks links={links} page={page} onSelect={(event) => {
              if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) dismiss(false);
            }} />
          </nav>
        </div>
      </dialog>
    </>
  );
}

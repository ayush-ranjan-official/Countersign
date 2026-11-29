import { useEffect, useRef, useState } from "react";
import { useInView } from "motion/react";
import { createScene, damp, IsoCanvas, type IllustrationKind, type SettlementStage } from "./landingArtwork";

const cycleSeconds: Record<IllustrationKind, number> = {
  exchange: 4.4,
  terms: 4,
  tray: 4.2,
  interlock: 4.6,
  escrow: 4.8,
  seal: 4.3,
  next: 5,
};

type ArtworkOptions = {
  active: boolean;
  inView: boolean;
  reduceMotion: boolean;
  stage: SettlementStage;
};

function mountArtwork(canvas: HTMLCanvasElement, kind: IllustrationKind) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const ctx: CanvasRenderingContext2D = context;

  const scene = createScene[kind]();
  const animation = { p: 0, phase: 0 };
  let options: ArtworkOptions = { active: false, inView: false, reduceMotion: true, stage: "approvals" };
  let frameId = 0;
  let lastFrame = 0;
  let stageTransitionUntil = 0;
  let cycleTime = 0;

  function schedule() {
    if (!frameId) frameId = requestAnimationFrame(draw);
  }

  function draw(now: number) {
    frameId = 0;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(width * dpr);
    const pixelHeight = Math.round(height * dpr);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }

    const animate = options.inView;
    const dt = animate ? Math.min((now - (lastFrame || now - 16)) / 1000, 0.05) : 0;
    const looping = animate && !options.reduceMotion;
    if (looping) {
      cycleTime += dt;
      animation.phase += dt;
    }
    // A cosine cycle eases to a stop at both ends before reversing.
    const progress = (1 - Math.cos(2 * Math.PI * cycleTime / cycleSeconds[kind])) / 2;
    const target = looping
      ? progress + (options.active ? 0.15 * (1 - progress) : 0)
      : Number(options.inView);
    animation.p = animate ? damp(animation.p, target, options.reduceMotion ? 6 : 8, dt) : target;
    if (Math.abs(animation.p - target) < 0.001) animation.p = target;

    ctx.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
    ctx.clearRect(0, 0, width, height);
    scene.render(new IsoCanvas(ctx, width, height, kind === "escrow"), animation, dt);

    if (animate && (looping || animation.p !== target || now < stageTransitionUntil)) {
      lastFrame = now;
      schedule();
    } else {
      lastFrame = 0;
    }
  }

  const resize = new ResizeObserver(schedule);
  resize.observe(canvas);
  window.addEventListener("resize", schedule);
  schedule();

  return {
    update(next: ArtworkOptions) {
      if (next.inView && next.stage !== options.stage) {
        stageTransitionUntil = performance.now() + 1100;
      }

      options = next;
      scene.setState?.(next.stage, !next.inView);
      schedule();
    },
    destroy() {
      resize.disconnect();
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frameId);
    },
  };
}

export function LandingIllustration({
  kind,
  reduceMotion,
  state = "approvals",
}: {
  kind: IllustrationKind;
  reduceMotion: boolean;
  state?: SettlementStage;
}) {
  const artwork = useRef<HTMLCanvasElement>(null);
  const mounted = useRef<ReturnType<typeof mountArtwork>>();
  const inView = useInView(artwork, { amount: 0.35 });
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (!artwork.current) return;
    const renderer = mountArtwork(artwork.current, kind);
    mounted.current = renderer;
    return () => renderer?.destroy();
  }, [kind]);

  useEffect(() => {
    mounted.current?.update({ active: hovered, inView, reduceMotion, stage: state });
  }, [kind, hovered, inView, reduceMotion, state]);

  return (
    <canvas
      ref={artwork}
      className="detail-illustration"
      data-illustration={kind}
      data-stage={kind === "escrow" ? state : undefined}
      aria-hidden="true"
      onPointerEnter={(event) => {
        if (event.pointerType !== "touch" && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
          setHovered(true);
        }
      }}
      onPointerLeave={() => setHovered(false)}
    />
  );
}

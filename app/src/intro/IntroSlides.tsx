import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "motion/react";
import { LandingIllustration } from "../components/LandingIllustration";
import type { SettlementStage } from "../components/landingArtwork";

/**
 * Two 1920×1080 intro slides for the demo video, drawn with the app's own tokens and isometric artwork.
 * Keys: → / Space / click = next, ← = back, F = fullscreen, 1 / 2 = jump.
 * ?static renders the final state without motion (PNG export); ?slide=2 opens the second slide.
 * Every figure on screen comes from a real run: 55 Foundry tests, 21 of 21 attack-drill checks (docs/runs).
 */

const STAGE_WIDTH = 1920;
const STAGE_HEIGHT = 1080;
const params = new URLSearchParams(window.location.search);
const STATIC = params.has("static");
const FIRST_SLIDE = params.get("slide") === "2" ? 1 : 0;
const SLIDES = ["Why", "Countersign"] as const;
const EASE = [0.23, 1, 0.32, 1] as const;

// ------------------------------------------------------------------ icons (24 px line icons)

function Logo() {
  return (
    <svg className="logo" viewBox="0 0 28 28" aria-hidden="true">
      <rect width="28" height="28" rx="5" fill="#1e4436" />
      <path fill="#d6e7b7" d="M7 10.8 21 5.2v5L7 15.8zM7 17l10-4v5L7 22z" />
    </svg>
  );
}

const line = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const svg = (children: ReactNode) => () => <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" {...line}>{children}</svg>;

const Icon = {
  Check: svg(<path d="M5 12.5l4.5 4.5L19 7.5" />),
  Cross: svg(<path d="M6 6l12 12M18 6L6 18" />),
  Bolt: svg(<path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12z" />),
  Spark: svg(<path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z" />),
  Key: svg(<><circle cx="8" cy="15" r="4" /><path d="M11 12l8.5-8.5M16.5 6.5l2.5 2.5M14 9l2 2" /></>),
  Bond: svg(<><path d="M6 3h9l3 3v15H6z" /><path d="M9 10h6M9 14h6M9 18h3" /></>),
  People: svg(<><circle cx="8" cy="8" r="3" /><circle cx="16.5" cy="8" r="3" /><path d="M2.5 20c0-3.2 2.5-5.5 5.5-5.5s5.5 2.3 5.5 5.5M13 15c1-.3 2.2-.5 3.5-.5 3 0 5 2.3 5 5.5" /></>),
  Band: svg(<><path d="M3 6.5h18M3 17.5h18" strokeDasharray="2 3" /><path d="M4 13l4-3 4 2.5 4-3.5 4 2" /></>),
  Return: svg(<><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></>),
  Shield: svg(<><path d="M12 3l7.5 3v6c0 4.6-3.2 7.8-7.5 9-4.3-1.2-7.5-4.4-7.5-9V6z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></>),
};

const sequence: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.16, delayChildren: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.35, ease: "easeInOut" } },
};
const group: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.12 } } };
const rise: Variants = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { duration: 0.75, ease: EASE } },
};

export function IntroSlides() {
  const reduceMotion = useReducedMotion() ?? false;
  const still = STATIC || reduceMotion;
  const [index, setIndex] = useState(FIRST_SLIDE);
  const [idle, setIdle] = useState(false);
  const scale = useStageScale();

  useEffect(() => {
    const step = (delta: number) => setIndex((i) => Math.min(SLIDES.length - 1, Math.max(0, i + delta)));
    const onKey = (event: KeyboardEvent) => {
      if (["ArrowRight", "PageDown", " ", "Enter"].includes(event.key)) step(1);
      else if (["ArrowLeft", "PageUp", "Backspace"].includes(event.key)) step(-1);
      else if (event.key === "1" || event.key === "2") setIndex(Number(event.key) - 1);
      else if (event.key.toLowerCase() === "f") {
        if (document.fullscreenElement) void document.exitFullscreen();
        else void document.documentElement.requestFullscreen().catch(() => undefined);
      } else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Hide the cursor while recording: it disappears after 1.5 s without movement.
  useEffect(() => {
    let timer = window.setTimeout(() => setIdle(true), 1500);
    const onMove = () => {
      setIdle(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIdle(true), 1500);
    };
    window.addEventListener("pointermove", onMove);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <div className={`intro-viewport${idle ? " is-idle" : ""}`} onClick={() => setIndex((i) => Math.min(SLIDES.length - 1, i + 1))}>
      <div className={`intro-stage${still ? " is-still" : ""}`} style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
        <TopBar index={index} still={still} />
        <AnimatePresence mode="wait" initial={!still}>
          {index === 0 ? <SlideGap key="gap" still={still} /> : <SlideCountersign key="countersign" still={still} />}
        </AnimatePresence>
      </div>
    </div>
  );
}

function useStageScale() {
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / STAGE_WIDTH, window.innerHeight / STAGE_HEIGHT));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  return scale;
}

function useCountUp(target: number, delayMs: number, still: boolean) {
  const [value, setValue] = useState(still ? target : 0);
  useEffect(() => {
    if (still) {
      setValue(target);
      return;
    }
    let frame = 0;
    let start = 0;
    const timer = window.setTimeout(() => {
      const tick = (now: number) => {
        if (!start) start = now;
        const t = Math.min((now - start) / 1100, 1);
        setValue(Math.round(target * (1 - Math.pow(1 - t, 3))));
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, delayMs);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [target, delayMs, still]);
  return value;
}

// ------------------------------------------------------------------ shared chrome

function TopBar({ index, still }: { index: number; still: boolean }) {
  return (
    <motion.header className="intro-top" initial={still ? false : { opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
      <span className="intro-brand"><Logo />Countersign</span>
      <nav className="intro-steps" aria-label="Slides">
        {SLIDES.map((title, i) => (
          <span key={title} aria-current={i === index ? "step" : undefined}><b>0{i + 1}</b>{title}</span>
        ))}
      </nav>
      <span className="intro-badge"><Icon.Spark />Build Before Q-Day · Post-Quantum dApp</span>
    </motion.header>
  );
}

function Slide({ className, still, children }: { className: string; still: boolean; children: ReactNode }) {
  return (
    <motion.section className={`slide ${className}`} variants={sequence} initial={still ? false : "hidden"} animate="show" exit="exit">
      {children}
    </motion.section>
  );
}

// ------------------------------------------------------------------ slide 1: the gap

function SlideGap({ still }: { still: boolean }) {
  return (
    <Slide className="slide-gap" still={still}>
      <motion.p className="intro-overline gap-overline" variants={rise}>Why we built it</motion.p>
      <motion.h1 className="intro-title gap-title" variants={rise}>
        Securities settle on signatures.<br />
        <span>Q-Day breaks the keys behind them.</span>
      </motion.h1>

      <div className="gap-grid">
        <div className="gap-left">
          <motion.div className="glass timeline-card" variants={rise}>
            <header className="card-head"><span>A bond outlives its keys</span><em>5–30 year lifetimes</em></header>
            <div className="timeline">
              <div className="timeline-track"><span className="track-safe" /><span className="track-risk" /></div>
              <div className="timeline-node node-start"><i /><strong>Bond issued</strong><small>today</small></div>
              <div className="timeline-node node-qday"><i><Icon.Bolt /></i><strong>Q-Day</strong><small>date unknown</small></div>
              <div className="timeline-node node-end"><i /><strong>Still trading</strong><small>decades later</small></div>
            </div>
            <p className="timeline-caption">Stolen or broken, a classical key can forge a trade approval.</p>
          </motion.div>

          <motion.div className="glass stat-card" variants={rise}>
            <strong className="stat-figure">$40B+</strong>
            <div>
              <p>tokenized real-world assets already on chain</p>
              <small>rwa.xyz · Nov 2026</small>
            </div>
          </motion.div>
        </div>

        <motion.div className="gap-stack" variants={group}>
          <motion.p className="intro-overline" variants={rise}>On QoreChain today</motion.p>
          <motion.div className="glass stack-card" variants={rise}>
            <span className="stack-icon"><Icon.Bond /></span>
            <div><small>Issue</small><strong>QoreChain Asset Kit</strong><p>compliant CMTAT bond</p></div>
            <span className="pill ok"><Icon.Check />Available</span>
          </motion.div>
          <motion.div className="stack-card is-missing" variants={rise}>
            <span className="stack-icon">?</span>
            <div>
              <small>Settle</small>
              <strong>Delivery versus payment</strong>
              <p>with bilateral affirmation</p>
              <div className="missing-row"><span className="pill risk"><Icon.Cross />Not provided on EVM</span><cite>QoreChain Asset Kit README</cite></div>
            </div>
          </motion.div>
          <motion.div className="glass stack-card" variants={rise}>
            <span className="stack-icon"><Icon.Key /></span>
            <div><small>Sign</small><strong>QoreX wallet</strong><p>ML-DSA-87 post-quantum keys</p></div>
            <span className="pill ok"><Icon.Check />Available</span>
          </motion.div>
        </motion.div>
      </div>
    </Slide>
  );
}

// ------------------------------------------------------------------ slide 2: Countersign

const STAGES: { id: SettlementStage; title: string; headline: string; seller: string; buyer: string }[] = [
  { id: "approvals", title: "Approve", headline: "Both sides sign the same terms.", seller: "Signs the terms", buyer: "Signs the terms" },
  { id: "escrow", title: "Lock", headline: "Both deposits are held in escrow.", seller: "Bonds locked in escrow", buyer: "fUSD locked in escrow" },
  { id: "settlement", title: "Settle", headline: "One transaction swaps both legs.", seller: "Receives 100 fUSD", buyer: "Receives 10 CSB31" },
];

const GUARDS: { icon: ReactNode; text: string }[] = [
  { icon: <Icon.Key />, text: "Post-quantum affirmations" },
  { icon: <Icon.People />, text: "Four-eyes for large trades" },
  { icon: <Icon.Band />, text: "Signed fair-price band" },
  { icon: <Icon.Return />, text: "Refunds only to depositors" },
];

function SlideCountersign({ still }: { still: boolean }) {
  const [stageIndex, setStageIndex] = useState(still ? 2 : 0);
  const tests = useCountUp(55, 3200, still);
  const attacks = useCountUp(21, 3400, still);

  useEffect(() => {
    if (still) return;
    const timer = window.setInterval(() => setStageIndex((i) => (i + 1) % STAGES.length), 2600);
    return () => window.clearInterval(timer);
  }, [still]);
  const stage = STAGES[stageIndex]!;

  return (
    <Slide className="slide-countersign" still={still}>
      <div className="cs-head">
        <div>
          <motion.p className="intro-overline" variants={rise}>Countersign · post-quantum DvP</motion.p>
          <motion.h1 className="intro-title cs-title" variants={rise}>
            One trade. Both sides settle.<br />
            <span>Every approval post-quantum.</span>
          </motion.h1>
        </div>
        <motion.div className="gap-filled" variants={rise}>
          <p className="intro-overline">The gap, filled</p>
          <ol>
            <li><Icon.Check /><span>Issue</span><strong>Asset Kit</strong></li>
            <li className="is-new"><Logo /><span>Settle</span><strong>Countersign</strong><em>new</em></li>
            <li><Icon.Check /><span>Sign</span><strong>QoreX</strong></li>
          </ol>
        </motion.div>
      </div>

      <motion.div className="settle-panel" variants={rise}>
        <Party role="Seller" amount="10 CSB31" line={stage.seller} />
        <span className="connector" aria-hidden="true" />
        <figure className="settle-monitor">
          <LandingIllustration kind="escrow" reduceMotion={still} state={stage.id} />
          <figcaption>{stage.headline}</figcaption>
          <div className="settle-steps">
            {STAGES.map((s, i) => <span key={s.id} aria-current={i === stageIndex ? "step" : undefined}>{s.title}</span>)}
          </div>
        </figure>
        <span className="connector is-right" aria-hidden="true" />
        <Party role="Buyer" amount="100 fUSD" line={stage.buyer} />
      </motion.div>

      <motion.ul className="guards" variants={group}>
        {GUARDS.map((g) => (
          <motion.li key={g.text} className="glass" variants={rise}><span className="guard-icon">{g.icon}</span>{g.text}</motion.li>
        ))}
      </motion.ul>

      <div className="cs-bottom">
        <motion.div className="glass attack-card" variants={rise}>
          <p className="attack-line"><span>› affirm() signed with a stolen secp256k1 key</span></p>
          <div className="blocked-stamp"><strong>Blocked</strong><code>BadPqcSignature</code></div>
        </motion.div>
        <motion.dl className="glass proof" variants={rise}>
          <div><dt>{tests}</dt><dd>Foundry tests</dd></div>
          <div><dt>{attacks}/21</dt><dd>attacks blocked on testnet</dd></div>
          <div><dt>Live</dt><dd className="proof-url">countersign-seven-kappa.vercel.app</dd></div>
        </motion.dl>
      </div>
    </Slide>
  );
}

function Party({ role, amount, line }: { role: string; amount: string; line: string }) {
  return (
    <div className="party">
      <span className="party-role">{role}</span>
      <strong className="party-amount">{amount}</strong>
      <span className="party-line">{line}</span>
      <code className="sig-chip"><Icon.Shield />ML-DSA-87 ✓ pqcVerify</code>
    </div>
  );
}

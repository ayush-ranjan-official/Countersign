import { useEffect, useRef, useState } from "react";
import { addrUrl, DEPLOYMENT } from "../lib/config";
import { mountFooterScene } from "./landingFooterScene.js";
import "./landing-footer.css";

const source = "https://github.com/ayush-ranjan-official/Countersign";

export function LandingFooter() {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState("CLEARING · T+0 ATOMIC");

  useEffect(() => {
    if (stage.current && canvas.current) return mountFooterScene(stage.current, canvas.current, setPhase);
  }, []);

  return (
    <footer className="landing-footer">
      <div className="landing-footer-stage" ref={stage}>
        <canvas
          ref={canvas}
          role="img"
          aria-label="Isometric panorama of bonds and payment moving from the vault and treasury through atomic settlement"
        />
      </div>
      <div className="landing-footer-bar">
        <div className="landing-footer-inner">
          <div className="landing-footer-identity">
            <a className="landing-footer-brand" href="#/">
              <span className="wordmark-symbol" aria-hidden="true" />
              Countersign
            </a>
            <span className="landing-footer-phase">
              <span className="landing-footer-dot" aria-hidden="true" />
              {phase}
            </span>
          </div>
          <nav className="landing-footer-nav" aria-label="Footer navigation">
            <a href="#/overview">Overview</a>
            <a href="#/new">New trade</a>
            <a href="#/blotter">Activity</a>
            <a href={`${source}#readme`} target="_blank" rel="noreferrer">Docs</a>
            <a href={addrUrl(DEPLOYMENT.countersign)} target="_blank" rel="noreferrer">Contract</a>
            <a href={source} target="_blank" rel="noreferrer">Source</a>
          </nav>
          <span>QoreChain Diana · Testnet</span>
        </div>
      </div>
    </footer>
  );
}

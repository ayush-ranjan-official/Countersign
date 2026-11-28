import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";
import { txUrl } from "../lib/config";
import { landingExample } from "./landingExample";
import { LandingIllustration } from "./LandingIllustration";
import "./landing-details.css";

const bonds = `${landingExample.quantity} ${landingExample.bond}`;
const payment = `${landingExample.total} ${landingExample.currency}`;

const steps = [
  { title: "Agree on the terms", visual: "terms", detail: "Set the bond quantity, price per bond, and deadline. The buyer and seller sign the same terms." },
  { title: "Deposit both assets", visual: "tray", detail: "The seller locks the bonds in escrow. The buyer locks the payment." },
  { title: "Settle the trade", visual: "interlock", detail: "The contract sends the bonds to the buyer and the payment to the seller in one transaction." },
] as const;

const states = [
  { id: "approvals", title: "Approvals", headline: "Both sides approve the terms.", detail: "The contract checks each post-quantum signature against the signer’s registered key.", seller: `Offers ${bonds}`, buyer: `Offers ${payment}` },
  { id: "escrow", title: "Escrow", headline: "Both deposits are held in escrow.", detail: "The seller’s bonds and the buyer’s payment are held separately until the contract can settle the trade.", seller: `${bonds} held`, buyer: `${payment} held` },
  { id: "settlement", title: "Settlement", headline: "The exchange is complete.", detail: "In one transaction, the contract sends the payment to the seller and the bonds to the buyer.", seller: `Receives ${payment}`, buyer: `Receives ${bonds}` },
  { id: "missing", title: "Payment missing", headline: "The bonds stay in escrow.", detail: "If the trade expires before payment arrives, the seller can reclaim the deposited bonds.", seller: `${bonds} still held`, buyer: "Payment slot empty" },
] as const;

export function LandingDetails() {
  const [selected, setSelected] = useState<(typeof states)[number]>(states[0]);
  const [manual, setManual] = useState(false);
  const [playback, setPlayback] = useState(0);
  const exhibit = useRef<HTMLElement>(null);
  const completedPlayback = useRef<number | null>(null);
  const inView = useInView(exhibit, { amount: .65 });
  const reducedMotion = useReducedMotion();
  const motionEnabled = reducedMotion === false || playback > 0;

  useEffect(() => {
    if (!inView || !motionEnabled || manual || completedPlayback.current === playback) return;
    setSelected(states[0]);
    const deposit = window.setTimeout(() => setSelected(states[1]), 2400);
    const settle = window.setTimeout(() => {
      setSelected(states[2]);
      completedPlayback.current = playback;
    }, 5400);
    return () => {
      window.clearTimeout(deposit);
      window.clearTimeout(settle);
    };
  }, [inView, motionEnabled, manual, playback]);

  function playIllustrations() {
    setSelected(states[0]);
    setManual(false);
    setPlayback(previous => previous + 1);
  }

  return (
    <div className="landing-details" data-motion={motionEnabled ? "on" : undefined}>
      <section className="detail-section detail-assets" aria-labelledby="detail-assets-title">
        <div className="detail-lead">
          <h2 id="detail-assets-title">Bonds and payment move together.</h2>{" "}
          <p>Delivery versus payment means the seller gets paid when the buyer receives the bonds. Both transfers succeed or neither does.</p>
        </div>
        <figure className="detail-exchange">
          <LandingIllustration key={playback} kind="exchange" />
          <figcaption>
            <span>Seller receives <strong>{payment}</strong></span>
            <span>Buyer receives <strong>{bonds}</strong></span>
          </figcaption>
          <button className="detail-animation-play" type="button" onClick={playIllustrations}>
            {motionEnabled ? "Replay illustrations" : "Play illustrations"}
          </button>
        </figure>
      </section>

      <section className="detail-section detail-process" aria-labelledby="detail-process-title">
        <header className="detail-heading">
          <h2 id="detail-process-title">From agreement<br />to settlement</h2>
          <p>The trade moves through three steps. Both parties approve the terms before the contract can settle it.</p>
        </header>
        <ol className="detail-steps">
          {steps.map((step) => <li key={step.visual}>
            <LandingIllustration key={playback} kind={step.visual} />
            <h3>{step.title}</h3>
            <p>{step.detail}</p>
          </li>)}
        </ol>
      </section>

      <section className="detail-section detail-architecture" aria-labelledby="detail-architecture-title">
        <div className="settlement-feature">
          <div className="settlement-feature-copy">
            <div className="settlement-feature-label">
              <span className="wordmark-symbol" aria-hidden="true" />
              Settlement contract
            </div>
            <div>
              <h2 id="detail-architecture-title">One trade.<br />Both sides settle.</h2>
              <p>Follow a bond trade from approval to payout. The contract checks both signatures and deposits before releasing either asset.</p>
              <button className="settlement-replay" type="button" onClick={playIllustrations}>
                {motionEnabled ? "Replay settlement" : "Play settlement"} <span aria-hidden="true">↻</span>
              </button>
            </div>
          </div>
          <div className="settlement-feature-visual">
            <figure className="settlement-scene" ref={exhibit}>
              <div className="settlement-monitor" data-scanning={inView ? "true" : undefined}>
                <LandingIllustration key={playback} kind="escrow" state={selected.id} />
                <span className="settlement-monitor-label">{selected.headline}</span>
                <div className="settlement-scan" aria-hidden="true">
                  <span /><span /><span />
                </div>
              </div>
              <figcaption className="settlement-outcomes" aria-live="polite">
                <div><span>Seller</span><strong>{selected.seller}</strong></div>
                <div><span>Buyer</span><strong>{selected.buyer}</strong></div>
                <div className="settlement-outcome-status"><span>Status</span><strong>{selected.title}</strong></div>
              </figcaption>
            </figure>
            <div className="detail-exhibit-controls">
              <div className="detail-states" role="group" aria-label="Settlement illustration states">
                {states.map((state) => <button type="button" key={state.id}
                  aria-pressed={selected.id === state.id}
                  onClick={() => { setManual(true); setSelected(state); }}>{state.title}</button>)}
              </div>
              <p className="detail-state-copy" aria-live="polite">{selected.detail}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="detail-section detail-proof" aria-labelledby="detail-proof-title">
        <header className="detail-heading">
          <h2 id="detail-proof-title">Two transfers.<br />One receipt.</h2>
          <p>See what both parties received in a completed trade on the QoreChain Diana testnet.</p>
        </header>
        <div className="detail-proof-layout">
          <LandingIllustration key={playback} kind="seal" />
          <div className="detail-receipt">
            <dl>
              <div><dt>Buyer received</dt><dd>{bonds}</dd></div>
              <div><dt>Seller received</dt><dd>{payment}</dd></div>
            </dl>
            <div className="detail-receipt-link">
              <code>{landingExample.receipt.slice(0, 10)}…{landingExample.receipt.slice(-6)}</code>
              <a href={txUrl(landingExample.receipt)} target="_blank" rel="noreferrer">View on explorer <span aria-hidden="true">↗</span></a>
            </div>
          </div>
        </div>
      </section>

      <section className="detail-section detail-final" aria-labelledby="detail-final-title">
        <LandingIllustration key={playback} kind="next" />
        <h2 id="detail-final-title">Try your first bond trade.</h2>
        <p>Use the setup checklist to connect QoreX, prepare test assets, and open a trade.</p>
        <a className="detail-start" href="#/overview">Get started on testnet <span aria-hidden="true">↗</span></a>
      </section>
    </div>
  );
}

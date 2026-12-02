# Demo video: intro slides and narration

The first part of the demo video: two slides, about **85 seconds**, before the live app. The whole video must stay **at or under 3:00**, so the live demo keeps about 1:30.

| | |
|---|---|
| Slide 1 (static) | [`intro-slide-1.png`](intro-slide-1.png), 1920×1080 |
| Slide 2 (static) | [`intro-slide-2.png`](intro-slide-2.png), 1920×1080 |
| Animated version (to screen-record) | https://countersign-seven-kappa.vercel.app/intro.html (or `http://localhost:5173/intro.html` with `pnpm --dir app dev`) |
| Source | `app/intro.html`, `app/src/intro/`. The page uses the app's own fonts, colours and escrow artwork. |

## How to record

1. Open the animated page in Chrome and press **F** for fullscreen. The page scales to any screen size. The cursor hides after 1.5 s without movement.
2. Start the screen recorder (QuickTime: File → New Screen Recording; or OBS), then reload the page so slide 1 animates in on camera.
3. Read the slide 1 lines. At the **[→]** cue, press **→** (or Space, or click).
4. Read the slide 2 lines. Stop at "Let's see it working." Then cut to the live app.

Keys: **→ / Space / click** next · **←** back · **1 / 2** jump to a slide · **F** fullscreen. Add `?static` to the URL to show the final frame with no motion. That's how the PNGs were made.

**Without animation:** put the two PNGs in the video editor and record the voice-over on top. Slide 1 runs about 40 s, slide 2 about 45 s.

## Narration (about 210 words, 84 s at a calm 150 words per minute)

Lines in *[square brackets]* are optional. Dropping all three gives about 67 s.

### Slide 1: "Securities settle on signatures" (about 40 s)

| On screen | Say |
|---|---|
| Headline animates in | "Every big securities trade settles the same way: **delivery versus payment**. The bonds move only if the money moves, and each side approves the trade with a signature." |
| Timeline draws, the Q-Day marker pulses | "Today, those signatures come from classical keys. Keys get stolen today, and on **Q-Day** a quantum computer could break them. Yet a bond issued now can trade for **decades**." |
| $40B+ tile | *[Tokenized real-world assets already pass **forty billion dollars** on chain.]* |
| QoreChain stack, the empty "Settle" slot pulses | "On QoreChain, the **Asset Kit** issues a compliant bond, and **QoreX** signs with post-quantum keys. But the kit's own README says delivery versus payment is **not provided on EVM**. That's the piece we built." |

**[→] next slide**

### Slide 2: "One trade. Both sides settle." (about 45 s)

The escrow artwork cycles through **Approve → Lock → Settle** by itself, every 2.6 s. You don't have to keep pace with it.

| On screen | Say |
|---|---|
| Headline; "Settle: Countersign" fills the gap | "This is **Countersign**. The seller and the buyer each approve the exact terms with an **ML-DSA-87** signature. The contract checks it on chain with QoreChain's **pqcVerify** precompile, against a key each party has proven it owns." |
| Escrow panel: Lock → Settle | "Both sides lock their assets, and **one transaction swaps them, or nothing moves**." |
| Guard chips | *[Large trades also need a compliance officer's post-quantum approval, and the price must sit inside a signed fair-value band.]* *[If the deadline passes, each side gets back only what it put in.]* |
| The attack line types out, then the BLOCKED stamp | "So an attacker holding a **stolen classical key is still blocked**. **Fifty-five** tests, and **twenty-one out of twenty-one** attacks blocked live on testnet. Let's see it working." |

### Pronunciation
- **ML-DSA-87**: "M-L-D-S-A eighty-seven"
- **pqcVerify**: "P-Q-C verify"
- **CMTAT**: "C-M-T-A-T"
- **fUSD**: "test dollars" or "F-U-S-D"
- **Q-Day**: "queue day"

## Where every number comes from (nothing on the slides is estimated)

| On the slide | Source |
|---|---|
| 55 Foundry tests | `forge test` on 2 Dec 2026: "55 tests passed, 0 failed" |
| 21/21 attacks blocked on testnet | [`docs/runs/attack-2026-11-27.log`](../runs/attack-2026-11-27.log): "21 checks, 0 failed", run against the real precompiles |
| DvP "not provided on EVM" | QoreChain Asset Kit README, section "Not provided by this kit on EVM" |
| $40B+ tokenized real-world assets | rwa.xyz distributed (on-chain) value. Reports from late Nov 2026 put it at about $41.5–41.8B; it was $38–39B in Sep–Oct. Re-check rwa.xyz before recording if you want the exact day's figure. |
| 5–30 year lifetimes | typical bond maturities, as given in CLAUDE.md §1 |
| Live URL | the Vercel production deployment (`docs/DEMO.md`, "Hosted app") |

**Not claimed:** the QCAI audit. Its Stage 1 had not run when these slides were made. Add it to the closing part of the video only once the reports are in `docs/audit/`.

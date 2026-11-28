import { useRef } from "react";
import { useInView } from "motion/react";

type IllustrationKind = "exchange" | "terms" | "tray" | "interlock" | "escrow" | "seal" | "next";
type TradeState = "approvals" | "escrow" | "settlement" | "missing";

function Tile({ payment = false, detailed = false }: { payment?: boolean; detailed?: boolean }) {
  return <g className={payment ? "iso-payment" : "iso-bond"}>
    <path className="iso-face" d="M-35 0 0 20 35 0v8L0 28-35 8Z" />
    <path className="iso-face" d="M-35 0 0-20 35 0 0 20Z" />
    <path className="iso-guide" d="M0 20v8" />
    {payment
      ? <path d="m-17 0 17-10L17 0 0 10Z" />
      : <path d="m-14-2 14-8m-7 12 14-8" />}
    {detailed && <path className="iso-etch" d="m-28 0 28-16L28 0 0 16Zm7 14 6 3m5 3 6 3m13 1 6-3m5-3 6-3" /> }
  </g>;
}

function Pair({ exchange = false }: { exchange?: boolean }) {
  return <>
    <g className="iso-pair-base">
      <path className="iso-guide" d="m30 109 62-36 62 36-62 36Zm136 0 62-36 62 36-62 36Z" />
      <path className="iso-etch" d="m30 109v7l62 36 62-36v-7m-62 36v7m74-43v7l62 36 62-36v-7m-62 36v7M45 109l47-27 47 27-47 27Zm136 0 47-27 47 27-47 27Z" />
      <path className="iso-guide iso-dashed" d="M92 46v23m136-23v23M45 123l-9 5m104-5 9 5m31-5-9 5m104-5 9 5" />
    </g>
    <g transform="translate(92 90)"><g className="iso-pair-left"><Tile payment={exchange} detailed /></g></g>
    <g transform="translate(228 90)"><g className="iso-pair-right"><Tile payment={!exchange} detailed /></g></g>
    {exchange
      ? <path className="iso-flow iso-pair-flow" d="M133 67h54m-6-5 6 5-6 5m6 44h-54m6-5-6 5 6 5" />
      : <path className="iso-flow iso-pair-flow" d="m146 95 14-8 14 8-14 8Z" />}
  </>;
}

function Terms() {
  return <>
    <path className="iso-guide" d="m49 100 112-65 111 65-111 65Z" />
    <g transform="matrix(.866 .5 -.866 .5 165 41)">
      <path className="iso-face" d="M10 5h100v90H10z" transform="translate(6 7)" />
      <path className="iso-face" d="M0 0h100v90H0z" />
      <path className="iso-guide" d="M14 18h70" />
      <path className="iso-guide" d="M39 36h44M39 57h44M39 78h30" />
      <path className="iso-bond iso-check" pathLength="1" d="m15 34 5 5 8-9" />
      <path className="iso-bond iso-check" pathLength="1" d="m15 55 5 5 8-9" />
      <path className="iso-bond iso-check" pathLength="1" d="m15 76 5 5 8-9" />
    </g>
  </>;
}

function Deposits() {
  return <>
    <path className="iso-face" d="m52 101 109 62 109-62v-15L161 24 52 86Zm0-15 109 62 109-62m-109 62v15" />
    <path className="iso-guide" d="m82 87 45-26 35 20-45 26Zm78 1 44-26 35 20-44 26Z" />
    <path className="iso-flow iso-dashed" d="M122 54v18m-5-5 5 5 5-5m75-13v18m-5-5 5 5 5-5" />
    <g transform="translate(122 84)"><g className="iso-deposit"><g transform="scale(.73)"><Tile /></g></g></g>
    <g transform="translate(202 84)"><g className="iso-deposit iso-deposit-payment"><g transform="scale(.73)"><Tile payment /></g></g></g>
  </>;
}

function Interlock() {
  return <>
    <path className="iso-guide" d="m51 98 109-63 109 63-109 63Z" />
    <g className="iso-bond iso-join-left">
      <path className="iso-face" d="m70 93 58-33 36 21-15 9 15 9-25 14-33 19-36-21Z" />
      <path className="iso-face" d="m70 93 36 21 33-19 25-14-36-21Zm36 21v18m33-37v18" />
    </g>
    <g className="iso-payment iso-join-right">
      <path className="iso-face" d="m152 106 23-14-15-9 31-18 57 33v18l-58 34-38-22Z" />
      <path className="iso-face" d="m152 106 38 22 58-30-57-33-31 18 15 9Zm38 22v22" />
    </g>
    <path className="iso-flow" d="m62 64 21 12m-13 1 13-1-6-10m184 67-21-12m12-1-12 1 6 10" />
  </>;
}

function Receipt() {
  return <>
    <path className="iso-guide" d="m52 112 106-61 109 61-109 63Z" />
    <g transform="matrix(.866 .5 -.866 .5 151 31)">
      <path className="iso-face" d="M0 0h103v115H0z" transform="translate(5 7)" />
      <path className="iso-face" d="M0 0h103v115H0z" />
      <path className="iso-guide" d="M15 19h60m-60 16h72m-72 16h54m-54 16h29" />
      <g className="iso-stamp">
        <circle className="iso-bond" cx="71" cy="83" r="18" />
        <path className="iso-bond iso-check" pathLength="1" d="m63 83 5 5 10-10" />
      </g>
    </g>
  </>;
}

const escrowPositions = {
  approvals: { bond: [48, 100], payment: [272, 100] },
  escrow: { bond: [122, 88], payment: [198, 88] },
  settlement: { bond: [272, 113], payment: [48, 113] },
  missing: { bond: [122, 88], payment: [198, 88] },
} as const;

function Escrow({ state }: { state: TradeState }) {
  const positions = escrowPositions[state];
  return <>
    <path className="iso-face" d="m75 103 85-49 85 49v14l-85 49-85-49Zm0 0 85 49 85-49m-85 49v14" />
    <path className="iso-guide" d="m90 96 70-40 70 40-70 41Zm70-40v81" />
    <path className="iso-guide iso-dashed" d="m98 88 24-14 24 14-24 14Zm76 0 24-14 24 14-24 14Z" />
    <g className="iso-state-mark" key={state}>
      {state === "approvals" && <path className="iso-flow" d="m111 47 5 5 10-11m65 6 5 5 10-11" />}
      {state === "escrow" && <path className="iso-flow" d="M155 113v-5a5 5 0 0 1 10 0v5m-13 0h16v11h-16z" />}
      {state === "settlement" && <path className="iso-flow" d="M119 65Q177 23 236 86m-9-2 9 2-1-9M201 65Q143 23 84 86m1-9-1 9 9-2" />}
      {state === "missing" && <path className="iso-payment iso-dashed" d="m174 88 24-14 24 14-24 14Z" />}
    </g>
    <g className="iso-moving" style={{ transform: `translate(${positions.bond[0]}px,${positions.bond[1]}px)` }}>
      <g transform="scale(.7)"><Tile /></g>
    </g>
    <g className="iso-moving" style={{ transform: `translate(${positions.payment[0]}px,${positions.payment[1]}px)`, opacity: state === "missing" ? 0 : 1 }}>
      <g transform="scale(.7)"><Tile payment /></g>
    </g>
  </>;
}

export function LandingIllustration({ kind, state = "approvals" }: { kind: IllustrationKind; state?: TradeState }) {
  const artwork = useRef<SVGSVGElement>(null);
  const inView = useInView(artwork, { amount: .68 });
  const isStep = kind === "terms" || kind === "tray" || kind === "interlock";
  return <svg ref={artwork} data-in-view={inView ? "true" : undefined} className={`detail-illustration detail-illustration-${kind}`} data-illustration={kind}
    data-stage={kind === "escrow" ? state : undefined} viewBox={isStep ? "40 19 240 151" : "0 0 320 181"} aria-hidden="true" focusable="false">
    {kind === "exchange" && <Pair exchange />}
    {kind === "next" && <Pair />}
    {kind === "terms" && <Terms />}
    {kind === "tray" && <Deposits />}
    {kind === "interlock" && <Interlock />}
    {kind === "seal" && <Receipt />}
    {kind === "escrow" && <Escrow state={state} />}
  </svg>;
}

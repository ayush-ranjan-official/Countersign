import { useEffect, useId, useRef, useState, type ReactNode, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { useAccount, useConnect, useDisconnect, useSwitchChain } from "wagmi";
import { getQorexEip1193Provider } from "@qorechain/qorex-rainbowkit";
import { addrUrl } from "../lib/config";
import { isQorexConnector } from "../lib/qorex";
import { CopyButton, short } from "./ui";

function WalletPopover({ label, primary, children }: { label: string; primary?: boolean; children: (close: () => void) => ReactNode }) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [anchor, setAnchor] = useState<{ top: number; left: number }>();
  const open = Boolean(anchor);
  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector<HTMLElement>("button:not(:disabled), a")?.focus();
    function outside(event: PointerEvent) {
      const target = event.target as Node;
      if (!trigger.current?.contains(target) && !panel.current?.contains(target)) setAnchor(undefined);
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setAnchor(undefined);
      trigger.current?.focus();
    }
    const reposition = () => {
      const rect = trigger.current?.getBoundingClientRect();
      if (rect) setAnchor({ top: rect.bottom, left: rect.left });
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition);
    };
  }, [open]);

  function toggle(event: MouseEvent<HTMLButtonElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    setAnchor(anchor ? undefined : { top: rect.bottom, left: rect.left });
  }

  return (
    <>
      <button ref={trigger} type="button" className={primary ? "primary wallet-connect-button" : "ghost"}
        aria-expanded={!!anchor} aria-controls={anchor ? id : undefined} onClick={toggle}>
        {label}{!primary && <span aria-hidden="true">⌄</span>}
      </button>
      {anchor && createPortal(
        <div id={id} ref={panel} className="wallet-popover" role="group" aria-label={label}
          style={{ top: anchor.top + 8, left: Math.max(8, Math.min(anchor.left, innerWidth - 264)) }}>
          {children(() => { setAnchor(undefined); trigger.current?.focus(); })}
        </div>,
        document.body,
      )}
    </>
  );
}

export function WalletMenu() {
  const account = useAccount();
  const connection = useConnect();
  const disconnect = useDisconnect();
  const network = useSwitchChain();
  const [addressError, setAddressError] = useState("");
  if (account.isReconnecting) {
    return <button className="primary wallet-connect-button" type="button" disabled>Connecting…</button>;
  }
  if (!account.address || !account.isConnected) {
    const qorex = getQorexEip1193Provider();
    const options = connection.connectors.filter((item) =>
      item.id === "qorex" ? Boolean(qorex) : !isQorexConnector(item));
    return <WalletPopover key="connect" label="Connect Wallet" primary>{(close) => (
      <>
        {options.map((connector) => (
          <button className="ghost" type="button" key={connector.uid} disabled={connection.isPending}
            onClick={() => connection.connect({ connector }, { onSuccess: close })}>{connector.name}</button>
        ))}
        {!qorex && <a className="text-link" href="https://chromewebstore.google.com/detail/qorex/cflpnggbnnifibblifgbeobogdpfjpcg" target="_blank" rel="noreferrer">Install QoreX</a>}
        {connection.error && <p className="status bad" role="status">{connection.error.message.split("\n")[0]}</p>}
      </>
    )}</WalletPopover>;
  }

  const { address } = account;
  return (
    <>
      <WalletPopover key="network" label={account.chain?.name ?? "Unsupported network"}>{(close) => (
        <>
          {network.chains.map((chain) => (
            <button className="ghost" type="button" key={chain.id} disabled={network.isPending}
              aria-current={chain.id === account.chainId ? "true" : undefined}
              onClick={() => {
                if (chain.id === account.chainId) close();
                else network.switchChain({ chainId: chain.id }, { onSuccess: close });
              }}>{chain.name}</button>
          ))}
          {network.error && <p className="status bad" role="status">{network.error.message.split("\n")[0]}</p>}
        </>
      )}</WalletPopover>
      <WalletPopover key="account" label={short(address)}>{(close) => (
        <>
          <p className="mono" title={address}>{short(address, 10)}</p>
          <CopyButton text={address} label="Copy address" />
          <a className="text-link" href={addrUrl(address)} target="_blank" rel="noreferrer">View on explorer</a>
          <button className="ghost" type="button" disabled={disconnect.isPending} onClick={() => {
            setAddressError("");
            disconnect.disconnect(undefined, { onSuccess: close, onError: (error) => setAddressError(error.message) });
          }}>Disconnect</button>
          {addressError && <p className="status bad" role="status">{addressError}</p>}
        </>
      )}</WalletPopover>
    </>
  );
}

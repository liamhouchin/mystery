"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";

/** A scannable code for the game's address, printed in ink on paper. */
export function JoinCode({ code }: { code: string }) {
  const [svg, setSvg] = useState<string>("");
  const [url, setUrl] = useState("");

  useEffect(() => {
    const u = `${window.location.origin}/g/${code}`;
    let active = true;
    QRCode.toString(u, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#1b1c20", light: "#f3f1ec" } })
      .catch(() => "")
      .then((value) => {
        if (active) {
          setUrl(u);
          setSvg(value);
        }
      });
    return () => { active = false; };
  }, [code]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="qr w-[200px] max-w-full rounded-md bg-paper p-2.5 lg:w-[300px]" role="img" aria-label={`Code to join this gathering: ${code}`}>
        {/* The SVG comes from the qrcode library, not from user input. */}
        {svg ? <div dangerouslySetInnerHTML={{ __html: svg }} /> : <div className="aspect-square" />}
      </div>
      <p className="m-0 text-center font-mono text-[26px] tracking-[0.3em]">{code}</p>
      {url ? <p className="m-0 break-all text-center text-[13px] text-muted">{url.replace(/^https?:\/\//, "")}</p> : null}
    </div>
  );
}

/** Sends the game link through the phone's own share sheet, or copies it. */
export function ShareLink({ code }: { code: string }) {
  const [note, setNote] = useState("");
  async function share() {
    const url = `${window.location.origin}/g/${code}`;
    try {
      if (navigator.share) await navigator.share({ title: "Join our murder mystery", url });
      else { await navigator.clipboard.writeText(url); setNote("Link copied."); }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setNote("Couldn't share. Show them the code instead.");
    }
  }
  return (
    <div className="flex flex-col items-center gap-1">
      <button type="button" onClick={share} className="min-h-11 text-[15px] underline underline-offset-4">Share link</button>
      {note ? <p role="status" className="m-0 text-sm text-muted">{note}</p> : null}
    </div>
  );
}

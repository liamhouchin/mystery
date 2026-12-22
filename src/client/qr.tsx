"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { Sheet } from "./ui";

/** A scannable code for the game's address, printed in ink on paper. */
export function JoinCode({ code }: { code: string }) {
  const [svg, setSvg] = useState<string>("");
  const [url, setUrl] = useState("");

  useEffect(() => {
    const u = `${window.location.origin}/g/${code}`;
    let active = true;
    QRCode.toString(u, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#302017", light: "#f5e6c9" } })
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
    <Sheet label="Invite your guests">
      <div className="flex flex-col items-center gap-3">
        <div className="qr w-[200px] max-w-full lg:w-[280px]" role="img" aria-label={`Code to join this gathering: ${code}`}>
          {/* The SVG comes from the qrcode library, not from user input. */}
          {svg ? <div dangerouslySetInnerHTML={{ __html: svg }} /> : <div className="aspect-square" />}
        </div>
        <p className="m-0 text-center font-mono text-[26px] font-medium tracking-[0.3em]">{code}</p>
        {url ? <p className="m-0 break-all text-center text-sm text-ink-soft">{url.replace(/^https?:\/\//, "")}</p> : null}
        <p className="m-0 text-center text-[15px] leading-snug text-ink-soft">Scan it, or send the link to the group chat.</p>
      </div>
    </Sheet>
  );
}

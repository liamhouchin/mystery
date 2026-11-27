"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";

/** A scannable code for the game's address, printed in ink on paper. */
export function JoinCode({ code }: { code: string }) {
  const [svg, setSvg] = useState<string>("");
  const [url, setUrl] = useState("");

  useEffect(() => {
    const u = `${window.location.origin}/g/${code}`;
    setUrl(u);
    QRCode.toString(u, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#2a2118", light: "#efe3c4" } })
      .then(setSvg)
      .catch(() => setSvg(""));
  }, [code]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="qr w-[200px] max-w-full lg:w-[300px] bg-paper p-2 shadow-card" role="img" aria-label={`Code to join this gathering: ${code}`}>
        {/* The SVG comes from the qrcode library, not from user input. */}
        {svg ? <div dangerouslySetInnerHTML={{ __html: svg }} /> : <div className="aspect-square" />}
      </div>
      <p className="m-0 text-center text-[26px] tracking-[0.3em]">{code}</p>
      {url ? <p className="m-0 break-all text-center text-[13px] text-chalk-dim">{url.replace(/^https?:\/\//, "")}</p> : null}
    </div>
  );
}

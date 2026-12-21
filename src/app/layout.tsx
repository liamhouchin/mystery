import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BRAND } from "@/lib/brand";

export const metadata: Metadata = {
  title: BRAND.name,
  description: BRAND.tagline,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#191513",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,700&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@500&display=swap" />
      </head>
      <body>
        {/* Tint cool shadow pixels on the portrait sprite. Keep warm skin and separate accessories intact. */}
        <svg width="0" height="0" className="absolute" aria-hidden="true">
          <defs>
            <filter id="portrait-warmth" colorInterpolationFilters="sRGB">
              <feColorMatrix in="SourceGraphic" result="cool" values="
                0 0 0 0 0
                0 0 0 0 0
                0 0 0 0 0
                -12 6 6 0 0" />
              <feColorMatrix in="SourceGraphic" result="walnut" values="
                0 .7 .6 0 0
                0 .6 .25 0 0
                0 .3 .25 0 0
                0 0 0 1 0" />
              <feComposite in="walnut" in2="cool" operator="in" />
              <feComposite in2="SourceGraphic" operator="over" />
            </filter>
          </defs>
        </svg>
        {children}
      </body>
    </html>
  );
}

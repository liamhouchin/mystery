import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BRAND } from "@/lib/brand";

export const metadata: Metadata = {
  title: BRAND.name,
  description: BRAND.tagline,
  openGraph: { title: BRAND.name, description: BRAND.tagline, images: [`${BRAND.origin}/og/invite.jpg`] },
  twitter: { card: "summary_large_image", images: [`${BRAND.origin}/og/invite.jpg`] },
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

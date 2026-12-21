const development = process.env.NODE_ENV === "development";
const policy = [
  "default-src 'self'", "base-uri 'self'", "frame-ancestors 'none'", "object-src 'none'",
  "form-action 'self'", "img-src 'self' data: blob:", "font-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  // Static App Router pages inline their hydration scripts. Eval is only needed by HMR.
  "script-src 'self' 'unsafe-inline'" + (development ? " 'unsafe-eval'" : ""),
  "connect-src 'self'" + (development ? " ws: wss:" : ""),
].join("; ");

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "Content-Security-Policy", value: policy },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "no-referrer" },
      { key: "X-Content-Type-Options", value: "nosniff" },
    ] }];
  },
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdfkit resolves its own internals (#standard-fonts/*, #fs, #zlib,
  // #stream) through Node's package.json "imports" subpath feature --
  // Next's static file tracing for serverless functions doesn't follow
  // that indirection, so the deployed function was missing files and
  // crashed with MODULE_NOT_FOUND on the first real request. Fixed
  // incrementally against real, live Vercel errors, not guessed in one
  // shot: first pass only included pdfkit/js/** (fixed the
  // #standard-fonts/Helvetica crash), but pdfkit's own package.json
  // imports map ALSO points #fs/#zlib/#stream at files under lib/ --
  // narrower globs kept surfacing one missing subpath at a time.
  // Including the whole package removes that whack-a-mole entirely.
  outputFileTracingIncludes: {
    "/api/send-summary": ["./node_modules/pdfkit/**"],
  },
};

export default nextConfig;

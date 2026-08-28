import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // @react-pdf/renderer depends on pdfkit, which loads its standard font
  // data (standard-fonts/*.cjs, plus a data/ and chunks/ subtree) via a
  // dynamic require Next's automatic file tracing for serverless
  // functions doesn't follow -- the deployed function was missing them
  // and crashed with MODULE_NOT_FOUND on the first real request.
  // Confirmed directly against a live Vercel deployment (checked the real
  // installed package's file layout rather than guessing the extension --
  // first guess was *.afm, the real files are *.cjs/*.mjs). Including the
  // whole pdfkit/js subtree rather than enumerating exact files, since a
  // second missing-file surprise from an incomplete glob isn't worth
  // saving a few KB in the function bundle.
  outputFileTracingIncludes: {
    "/api/send-summary": ["./node_modules/pdfkit/js/**"],
  },
};

export default nextConfig;

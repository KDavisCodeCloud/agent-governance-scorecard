import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* No special config needed -- see lib/summary-pdf.ts's module comment
     for why pdfkit and @react-pdf/renderer were both tried and dropped
     in favor of jsPDF, which has no dynamic filesystem/module-resolution
     dependency that would need this kind of workaround. */
};

export default nextConfig;

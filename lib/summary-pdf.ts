import PDFDocument from "pdfkit";
import { Gap, RiskBandInfo } from "./scoring";

// Direct pdfkit imperative API, not @react-pdf/renderer. Real bug found
// and root-caused, not guessed around: @react-pdf/renderer's custom
// reconciler expects React elements created by its OWN resolved `react`
// module instance, but JSX inside a Next.js Route Handler compiles
// through Next's own internal React resolution for its server pipeline --
// the two didn't agree on element identity, producing "Minified React
// error #31: Objects are not valid as a React child" on every real
// request (confirmed against a live Next dev server with a full,
// non-minified stack trace pointing at the renderToBuffer(<Document/>)
// call, not assumed from a GitHub issue). Rendering with pdfkit's
// imperative API directly sidesteps the whole class of bug -- there's no
// React reconciliation happening at all, so there's no element-identity
// mismatch to have.

const BAND_COLORS: Record<RiskBandInfo["band"], string> = {
  low: "#15803d",
  medium: "#b45309",
  high: "#c2410c",
  critical: "#b91c1c",
};

export function renderSummaryPdf({
  score,
  riskBand,
  topGaps,
  consultingUrl,
}: {
  score: number;
  riskBand: RiskBandInfo;
  topGaps: Gap[];
  consultingUrl: string;
}): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "LETTER", margins: { top: 50, bottom: 50, left: 50, right: 50 } });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.fontSize(20).fillColor("#000000").text("Agent Governance Scorecard", { align: "left" });
    doc.fontSize(10).fillColor("#666666").text("THD Agentic Systems -- your results");
    doc.moveDown(1.5);

    doc.fontSize(28).fillColor("#000000").text(`${score}/100`, { continued: true });
    doc.fontSize(14).fillColor(BAND_COLORS[riskBand.band]).text(`  ${riskBand.label}`);
    doc.fontSize(11).fillColor("#333333").text(riskBand.summary);
    doc.moveDown(1.5);

    doc.fontSize(14).fillColor("#000000").text("Top gaps identified");
    doc.moveDown(0.5);
    for (const gap of topGaps) {
      doc.fontSize(11).fillColor("#000000").text(gap.text, { continued: false });
      doc.fontSize(10).fillColor("#333333").text(gap.consequence);
      doc.moveDown(0.75);
    }

    doc.moveDown(0.5);
    doc
      .fontSize(10)
      .fillColor("#000000")
      .text(
        `If you're deploying production AI agents and want these gaps closed, book a free 30-minute Architecture Audit: ${consultingUrl}`,
        { align: "left" }
      );

    doc.end();
  });
}

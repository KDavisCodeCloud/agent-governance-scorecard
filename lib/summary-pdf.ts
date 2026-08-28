import { jsPDF } from "jspdf";
import { Gap, RiskBandInfo } from "./scoring";

// jsPDF, not pdfkit, not @react-pdf/renderer -- both of those were tried
// first and both failed in real, root-caused ways on Vercel:
//   - @react-pdf/renderer: a React element-identity conflict between
//     Next's Route Handler JSX resolution and its custom reconciler
//     ("Minified React error #31" on every request).
//   - pdfkit: resolves its own internals via Node's package.json
//     "imports" subpath feature (#standard-fonts/*, #fs, #zlib, #stream).
//     Next's static file tracer doesn't correctly preserve whatever
//     directory-nesting assumption that resolution needs -- broadening
//     the traced file glob from js/** to the entire package still didn't
//     fix it, which is what confirmed this is a structural tracer/
//     "imports"-map incompatibility, not a missing-file problem globs
//     could solve.
// jsPDF has neither failure mode: it's pure JS with built-in vector
// fonts, no filesystem access and no package.json "imports"/"exports"
// subpath indirection for anything this PDF actually needs.

const BAND_COLORS: Record<RiskBandInfo["band"], [number, number, number]> = {
  low: [21, 128, 61],
  medium: [180, 83, 9],
  high: [194, 65, 12],
  critical: [185, 28, 28],
};

const PAGE_WIDTH = 612; // US Letter, points
const MARGIN = 50;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

export async function renderSummaryPdf({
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
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  let y = MARGIN;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(0, 0, 0);
  doc.text("Agent Governance Scorecard", MARGIN, y);
  y += 20;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  doc.text("THD Agentic Systems -- your results", MARGIN, y);
  y += 35;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(28);
  doc.setTextColor(0, 0, 0);
  doc.text(`${score}/100`, MARGIN, y);
  const scoreWidth = doc.getTextWidth(`${score}/100`);

  const [r, g, b] = BAND_COLORS[riskBand.band];
  doc.setFontSize(14);
  doc.setTextColor(r, g, b);
  doc.text(riskBand.label, MARGIN + scoreWidth + 12, y - 4);
  y += 20;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(51, 51, 51);
  const summaryLines = doc.splitTextToSize(riskBand.summary, CONTENT_WIDTH);
  doc.text(summaryLines, MARGIN, y);
  y += summaryLines.length * 14 + 25;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(0, 0, 0);
  doc.text("Top gaps identified", MARGIN, y);
  y += 20;

  for (const gap of topGaps) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(0, 0, 0);
    const questionLines = doc.splitTextToSize(gap.text, CONTENT_WIDTH);
    doc.text(questionLines, MARGIN, y);
    y += questionLines.length * 14 + 2;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(51, 51, 51);
    const consequenceLines = doc.splitTextToSize(gap.consequence, CONTENT_WIDTH);
    doc.text(consequenceLines, MARGIN, y);
    y += consequenceLines.length * 13 + 16;
  }

  y += 10;
  doc.setFillColor(243, 244, 246);
  const ctaText = `If you're deploying production AI agents and want these gaps closed, book a free 30-minute Architecture Audit: ${consultingUrl}`;
  const ctaLines = doc.splitTextToSize(ctaText, CONTENT_WIDTH - 24);
  const ctaBoxHeight = ctaLines.length * 14 + 24;
  doc.rect(MARGIN, y, CONTENT_WIDTH, ctaBoxHeight, "F");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  doc.text(ctaLines, MARGIN + 12, y + 18);

  const arrayBuffer = doc.output("arraybuffer");
  return Buffer.from(arrayBuffer);
}

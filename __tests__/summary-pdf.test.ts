import { describe, expect, it } from "vitest";
import { renderSummaryPdf } from "@/lib/summary-pdf";
import { RiskBandInfo, Gap } from "@/lib/scoring";

// Real bug this guards against: the original implementation used
// @react-pdf/renderer's React-based reconciler, which produced "Minified
// React error #31: Objects are not valid as a React child" on every real
// request in production -- a dual-React-instance conflict between Next's
// own Route Handler JSX resolution and @react-pdf/renderer's reconciler,
// confirmed against a live dev server with a full stack trace, not
// assumed. Rewritten to use pdfkit's imperative API directly, which has
// no React reconciliation step to have that class of bug at all.

describe("renderSummaryPdf", () => {
  it("produces valid PDF bytes", async () => {
    const riskBand: RiskBandInfo = {
      band: "critical",
      label: "Critical risk",
      summary: "Immediate action required.",
    };
    const topGaps: Gap[] = [
      { questionId: "a", text: "Question A?", consequence: "Bad things happen.", answer: "no" },
      { questionId: "b", text: "Question B?", consequence: "Other bad things happen.", answer: "partial" },
    ];

    const buffer = await renderSummaryPdf({
      score: 48,
      riskBand,
      topGaps,
      consultingUrl: "https://example.com",
    });

    expect(buffer.subarray(0, 4).toString()).toBe("%PDF");
    expect(buffer.length).toBeGreaterThan(500);
  });

  it("handles zero gaps without crashing", async () => {
    const riskBand: RiskBandInfo = { band: "low", label: "Low risk", summary: "Solid." };
    const buffer = await renderSummaryPdf({
      score: 100,
      riskBand,
      topGaps: [],
      consultingUrl: "https://example.com",
    });
    expect(buffer.subarray(0, 4).toString()).toBe("%PDF");
  });
});

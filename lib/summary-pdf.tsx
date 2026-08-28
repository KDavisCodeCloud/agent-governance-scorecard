import { Document, Page, Text, View, StyleSheet, renderToBuffer } from "@react-pdf/renderer";
import { Gap, RiskBandInfo } from "./scoring";

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 11, fontFamily: "Helvetica" },
  title: { fontSize: 20, marginBottom: 4, fontFamily: "Helvetica-Bold" },
  subtitle: { fontSize: 10, color: "#666666", marginBottom: 20 },
  scoreRow: { flexDirection: "row", alignItems: "center", marginBottom: 6 },
  scoreValue: { fontSize: 28, fontFamily: "Helvetica-Bold", marginRight: 10 },
  bandLabel: { fontSize: 14, fontFamily: "Helvetica-Bold" },
  summary: { fontSize: 11, marginBottom: 20, lineHeight: 1.4 },
  sectionHeading: { fontSize: 14, fontFamily: "Helvetica-Bold", marginBottom: 10, marginTop: 10 },
  gap: { marginBottom: 12 },
  gapQuestion: { fontFamily: "Helvetica-Bold", marginBottom: 2 },
  gapConsequence: { color: "#333333" },
  cta: { marginTop: 24, padding: 12, backgroundColor: "#f3f4f6" },
});

const BAND_COLORS: Record<RiskBandInfo["band"], string> = {
  low: "#15803d",
  medium: "#b45309",
  high: "#c2410c",
  critical: "#b91c1c",
};

export function SummaryPdfDocument({
  score,
  riskBand,
  topGaps,
  consultingUrl,
}: {
  score: number;
  riskBand: RiskBandInfo;
  topGaps: Gap[];
  consultingUrl: string;
}) {
  return (
    <Document>
      <Page size="LETTER" style={styles.page}>
        <Text style={styles.title}>Agent Governance Scorecard</Text>
        <Text style={styles.subtitle}>THD Agentic Systems -- your results</Text>

        <View style={styles.scoreRow}>
          <Text style={styles.scoreValue}>{score}/100</Text>
          <Text style={{ ...styles.bandLabel, color: BAND_COLORS[riskBand.band] }}>{riskBand.label}</Text>
        </View>
        <Text style={styles.summary}>{riskBand.summary}</Text>

        <Text style={styles.sectionHeading}>Top gaps identified</Text>
        {topGaps.map((gap) => (
          <View key={gap.questionId} style={styles.gap}>
            <Text style={styles.gapQuestion}>{gap.text}</Text>
            <Text style={styles.gapConsequence}>{gap.consequence}</Text>
          </View>
        ))}

        <View style={styles.cta}>
          <Text>
            If you&apos;re deploying production AI agents and want these gaps closed, book a free 30-minute
            Architecture Audit: {consultingUrl}
          </Text>
        </View>
      </Page>
    </Document>
  );
}

export async function renderSummaryPdf(props: Parameters<typeof SummaryPdfDocument>[0]): Promise<Buffer> {
  return renderToBuffer(<SummaryPdfDocument {...props} />);
}

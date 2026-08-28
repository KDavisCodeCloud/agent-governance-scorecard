import { Gap, RiskBandInfo } from "@/lib/scoring";
import { EmailCaptureForm } from "./EmailCaptureForm";
import { LinkedInShareButton } from "./LinkedInShareButton";

const BAND_STYLES: Record<RiskBandInfo["band"], { text: string; ring: string }> = {
  low: { text: "text-green", ring: "ring-green/30" },
  medium: { text: "text-amber", ring: "ring-amber/30" },
  high: { text: "text-amber", ring: "ring-amber/40" },
  critical: { text: "text-red", ring: "ring-red/40" },
};

export function ResultsView({
  sessionId,
  score,
  riskBand,
  topGaps,
  calendlyUrl,
  siteUrl,
}: {
  sessionId: string;
  score: number;
  riskBand: RiskBandInfo;
  topGaps: Gap[];
  calendlyUrl: string;
  siteUrl: string;
}) {
  const styles = BAND_STYLES[riskBand.band];

  return (
    <div className="flex flex-col gap-10">
      <div className={`rounded-xl border border-border bg-surface p-8 text-center ring-1 ${styles.ring}`}>
        <p className="font-mono text-xs text-foreground/50 mb-3 uppercase tracking-wide">Your score</p>
        <p className="font-heading text-6xl font-medium mb-2">{score}<span className="text-2xl text-foreground/40">/100</span></p>
        <p className={`text-lg font-medium ${styles.text}`}>{riskBand.label}</p>
        <p className="mt-3 text-sm text-foreground/70 max-w-md mx-auto">{riskBand.summary}</p>
      </div>

      {topGaps.length > 0 && (
        <div>
          <h3 className="font-heading text-lg font-medium mb-4">Your top {topGaps.length} gaps</h3>
          <div className="flex flex-col gap-3">
            {topGaps.map((gap) => (
              <div key={gap.questionId} className="rounded-lg border border-border bg-surface p-5">
                <p className="font-medium mb-1">{gap.text}</p>
                <p className="text-sm text-foreground/60">{gap.consequence}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-primary/30 bg-primary/10 p-8 text-center">
        <h3 className="font-heading text-xl font-medium mb-2">Want these gaps closed?</h3>
        <p className="text-sm text-foreground/70 mb-6">
          Book a free 30-minute Architecture Audit -- we&apos;ll walk through what a fractional
          engagement would actually fix first.
        </p>
        <a
          href={calendlyUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block rounded-lg bg-primary px-6 py-3 text-sm font-medium text-background hover:bg-primary-strong transition-colors"
        >
          Book a free 30-minute Architecture Audit
        </a>
      </div>

      <div className="flex flex-col gap-4">
        <h3 className="font-heading text-lg font-medium">Get the full findings</h3>
        <EmailCaptureForm sessionId={sessionId} />
      </div>

      <div className="flex justify-center pt-4 border-t border-border">
        <LinkedInShareButton score={score} siteUrl={siteUrl} />
      </div>
    </div>
  );
}

import { Resend } from "resend";

export async function sendSummaryEmail({
  to,
  score,
  riskLabel,
  pdfBuffer,
}: {
  to: string;
  score: number;
  riskLabel: string;
  pdfBuffer: Buffer;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("RESEND_API_KEY is not configured");
  }
  const fromAddress = process.env.RESEND_FROM_ADDRESS || "scorecard@thdagentic.com";
  const resend = new Resend(apiKey);

  const { error } = await resend.emails.send({
    from: fromAddress,
    to,
    subject: `Your Agent Governance Scorecard results -- ${score}/100 (${riskLabel})`,
    html: `<p>Attached is your full Agent Governance Scorecard summary -- you scored <strong>${score}/100</strong> (${riskLabel}).</p>
<p>If you have questions about any of the gaps identified, reply to this email.</p>`,
    attachments: [
      {
        filename: "agent-governance-scorecard-results.pdf",
        content: pdfBuffer,
      },
    ],
  });

  if (error) {
    throw new Error(`Resend send failed: ${error.message}`);
  }
}

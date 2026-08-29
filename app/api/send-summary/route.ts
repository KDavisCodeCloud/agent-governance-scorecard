import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase";
import { renderSummaryPdf } from "@/lib/summary-pdf";
import { sendSummaryEmail } from "@/lib/resend";
import { riskBandFor, Gap, CONSEQUENCES, POINTS } from "@/lib/scoring";
import { QUESTIONS } from "@/lib/questions";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface SendSummaryBody {
  sessionId: string;
  email: string;
}

export async function POST(request: NextRequest) {
  let body: SendSummaryBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.sessionId || !body.email) {
    return NextResponse.json({ error: "'sessionId' and 'email' are required" }, { status: 400 });
  }
  if (!EMAIL_RE.test(body.email)) {
    return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
  }

  const supabase = getSupabaseServerClient();

  const { data: session, error: sessionError } = await supabase
    .from("scorecard_sessions")
    .select("id, score")
    .eq("id", body.sessionId)
    .single();
  if (sessionError || !session) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  const { data: findings, error: findingsError } = await supabase
    .from("scorecard_findings")
    .select("question_id, answer")
    .eq("session_id", body.sessionId);
  if (findingsError || !findings) {
    return NextResponse.json({ error: "Could not load findings for this session" }, { status: 502 });
  }

  const riskBand = riskBandFor(session.score);
  const gaps: Gap[] = findings
    .filter((f) => f.answer !== "yes")
    .map((f) => {
      const question = QUESTIONS.find((q) => q.id === f.question_id)!;
      return {
        questionId: f.question_id,
        text: question.text,
        consequence: CONSEQUENCES[f.question_id],
        answer: f.answer,
      };
    })
    .sort((a, b) => POINTS[a.answer as keyof typeof POINTS] - POINTS[b.answer as keyof typeof POINTS])
    .slice(0, 3);

  const consultingUrl = process.env.CONSULTING_URL || "[CONSULTING_URL]";
  const pdfBuffer = await renderSummaryPdf({ score: session.score, riskBand, topGaps: gaps, consultingUrl });

  try {
    await sendSummaryEmail({ to: body.email, score: session.score, riskLabel: riskBand.label, pdfBuffer });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }

  const { error: updateError } = await supabase
    .from("scorecard_sessions")
    .update({ email: body.email })
    .eq("id", body.sessionId);
  if (updateError) {
    // The email already sent successfully -- don't tell the visitor this
    // failed when the thing they actually asked for (the email) worked.
    // Log-worthy, not user-facing.
    console.error(`Failed to record email on session ${body.sessionId}: ${updateError.message}`);
  }

  // Feeds the private thd-consulting-platform's marketing/lead-capture
  // service (Phase 8) -- same shared Supabase project, a separate table
  // (consulting_lead_captures) this repo writes into but doesn't own or read
  // back from. Best-effort: a failure here must never block the email
  // the visitor actually asked for, which has already sent successfully
  // by this point.
  const { error: leadError } = await supabase.from("consulting_lead_captures").insert({
    source: "scorecard",
    email: body.email,
    context: { score: session.score, risk_label: riskBand.label },
  });
  if (leadError) {
    console.error(`Failed to record consulting_lead_captures row for session ${body.sessionId}: ${leadError.message}`);
  }

  return NextResponse.json({ status: "sent" });
}

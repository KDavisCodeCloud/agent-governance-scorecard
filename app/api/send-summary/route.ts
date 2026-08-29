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

  const { error: updateError } = await supabase
    .from("scorecard_sessions")
    .update({ email: body.email })
    .eq("id", body.sessionId);
  if (updateError) {
    // Log-worthy, not user-facing -- the email send below still proceeds
    // regardless.
    console.error(`Failed to record email on session ${body.sessionId}: ${updateError.message}`);
  }

  // Feeds the private thd-consulting-platform's marketing/lead-capture
  // service (Phase 8) -- same shared Supabase project, a separate table
  // (consulting_lead_captures) this repo writes into but doesn't own or
  // read back from. Deliberately BEFORE the email send below, not
  // after: sendSummaryEmail can throw and return early (e.g. Resend's
  // sender domain isn't verified yet -- a real, currently-active
  // condition, not hypothetical), and a visitor who submitted a real
  // email address is still a real lead even when the email itself fails
  // to send. The optimizer sibling repo had this exact bug -- caught by
  // driving its real deployed API and finding zero rows landed -- fixed
  // here proactively before it shipped, not after hitting the same
  // failure independently.
  const { error: leadError } = await supabase.from("consulting_lead_captures").insert({
    source: "scorecard",
    email: body.email,
    context: { score: session.score, risk_label: riskBand.label },
  });
  if (leadError) {
    console.error(`Failed to record consulting_lead_captures row for session ${body.sessionId}: ${leadError.message}`);
  }

  try {
    await sendSummaryEmail({ to: body.email, score: session.score, riskLabel: riskBand.label, pdfBuffer });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }

  return NextResponse.json({ status: "sent" });
}

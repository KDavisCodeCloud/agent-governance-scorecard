import { NextRequest, NextResponse } from "next/server";
import { computeScore } from "@/lib/scoring";
import { Answer, QUESTION_IDS } from "@/lib/questions";
import { getSupabaseServerClient } from "@/lib/supabase";

interface ScoreRequestBody {
  answers: Record<string, Answer>;
  utmSource?: string;
}

export async function POST(request: NextRequest) {
  let body: ScoreRequestBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.answers || typeof body.answers !== "object") {
    return NextResponse.json({ error: "'answers' object is required" }, { status: 400 });
  }

  const submittedIds = Object.keys(body.answers);
  const missing = QUESTION_IDS.filter((id) => !submittedIds.includes(id));
  const unknown = submittedIds.filter((id) => !QUESTION_IDS.includes(id));
  if (missing.length > 0 || unknown.length > 0) {
    return NextResponse.json(
      { error: "Answers must cover exactly the 15 questions", missing, unknown },
      { status: 400 }
    );
  }
  const invalidValues = Object.values(body.answers).filter(
    (v) => v !== "yes" && v !== "partial" && v !== "no"
  );
  if (invalidValues.length > 0) {
    return NextResponse.json({ error: "Each answer must be 'yes', 'partial', or 'no'" }, { status: 400 });
  }

  let result;
  try {
    result = computeScore(body.answers);
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }

  const supabase = getSupabaseServerClient();
  const { data: session, error: sessionError } = await supabase
    .from("scorecard_sessions")
    .insert({
      score: result.normalizedScore,
      risk_band: result.riskBand.band,
      utm_source: body.utmSource ?? null,
    })
    .select("id")
    .single();

  if (sessionError || !session) {
    // No silent failure -- the scorecard result still renders for the
    // visitor (the score is real, computed locally in this request), but
    // we surface the persistence failure rather than pretending it
    // succeeded, since it means this result won't show up in analytics
    // or be resumable for the email-summary step.
    return NextResponse.json(
      { error: `Failed to persist session: ${sessionError?.message ?? "unknown error"}` },
      { status: 502 }
    );
  }

  const findingRows = QUESTION_IDS.map((questionId) => ({
    session_id: session.id,
    question_id: questionId,
    answer: body.answers[questionId],
    points: body.answers[questionId] === "yes" ? 7 : body.answers[questionId] === "partial" ? 3 : 0,
  }));
  const { error: findingsError } = await supabase.from("scorecard_findings").insert(findingRows);
  if (findingsError) {
    return NextResponse.json(
      { error: `Failed to persist findings: ${findingsError.message}` },
      { status: 502 }
    );
  }

  return NextResponse.json({
    sessionId: session.id,
    rawScore: result.rawScore,
    normalizedScore: result.normalizedScore,
    riskBand: result.riskBand,
    topGaps: result.topGaps,
  });
}

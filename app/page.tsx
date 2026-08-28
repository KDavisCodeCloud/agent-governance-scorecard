"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Answer, QUESTIONS } from "@/lib/questions";
import { RiskBandInfo, Gap } from "@/lib/scoring";
import { QuestionCard } from "@/components/QuestionCard";
import { ProgressBar } from "@/components/ProgressBar";
import { ResultsView } from "@/components/ResultsView";

interface ScoreResponse {
  sessionId: string;
  normalizedScore: number;
  riskBand: RiskBandInfo;
  topGaps: Gap[];
}

function ScorecardApp() {
  const searchParams = useSearchParams();
  const utmSource = searchParams.get("utm_source") ?? undefined;

  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"quiz" | "submitting" | "results" | "error">("quiz");
  const [result, setResult] = useState<ScoreResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  const currentQuestion = QUESTIONS[index];
  const siteUrl = typeof window !== "undefined" ? window.location.origin : "";

  async function submit(finalAnswers: Record<string, Answer>) {
    setPhase("submitting");
    try {
      const res = await fetch("/api/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: finalAnswers, utmSource }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Something went wrong scoring your answers.");
      }
      const data: ScoreResponse = await res.json();
      setResult(data);
      setPhase("results");
    } catch (err) {
      setErrorMessage((err as Error).message);
      setPhase("error");
    }
  }

  function handleAnswer(answer: Answer) {
    const updated = { ...answers, [currentQuestion.id]: answer };
    setAnswers(updated);

    if (index + 1 < QUESTIONS.length) {
      setIndex(index + 1);
    } else {
      submit(updated);
    }
  }

  return (
    <main className="flex-1 flex flex-col items-center px-6 py-16">
      <div className="w-full max-w-2xl">
        <header className="mb-10 text-center">
          <h1 className="font-heading text-3xl md:text-4xl font-medium mb-3">Agent Governance Scorecard</h1>
          <p className="text-foreground/60">
            15 questions. Answer honestly -- this is a diagnostic, not a test you can fail your way past.
          </p>
        </header>

        {phase === "quiz" && (
          <div className="flex flex-col gap-6">
            <ProgressBar current={index + 1} total={QUESTIONS.length} />
            <QuestionCard
              question={currentQuestion}
              index={index}
              total={QUESTIONS.length}
              selected={answers[currentQuestion.id] ?? null}
              onAnswer={handleAnswer}
            />
            {index > 0 && (
              <button
                type="button"
                onClick={() => setIndex(index - 1)}
                className="self-start text-sm text-foreground/50 hover:text-foreground/80 transition-colors"
              >
                &larr; Back
              </button>
            )}
          </div>
        )}

        {phase === "submitting" && (
          <div className="text-center py-20 text-foreground/60 font-mono text-sm">Scoring your answers...</div>
        )}

        {phase === "error" && (
          <div className="text-center py-20">
            <p className="text-red mb-4">{errorMessage}</p>
            <button
              type="button"
              onClick={() => submit(answers)}
              className="rounded-lg border border-border px-5 py-3 text-sm hover:border-primary/50 transition-colors"
            >
              Try again
            </button>
          </div>
        )}

        {phase === "results" && result && (
          <ResultsView
            sessionId={result.sessionId}
            score={result.normalizedScore}
            riskBand={result.riskBand}
            topGaps={result.topGaps}
            calendlyUrl={process.env.NEXT_PUBLIC_CALENDLY_URL || "[CALENDLY_URL]"}
            siteUrl={siteUrl}
          />
        )}
      </div>
    </main>
  );
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ScorecardApp />
    </Suspense>
  );
}

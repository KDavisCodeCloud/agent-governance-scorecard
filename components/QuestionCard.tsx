import { Answer, Question } from "@/lib/questions";

const OPTIONS: { value: Answer; label: string }[] = [
  { value: "yes", label: "Yes" },
  { value: "partial", label: "Partial" },
  { value: "no", label: "No" },
];

export function QuestionCard({
  question,
  index,
  total,
  selected,
  onAnswer,
}: {
  question: Question;
  index: number;
  total: number;
  selected: Answer | null;
  onAnswer: (answer: Answer) => void;
}) {
  return (
    <div className="rounded-xl border border-border bg-surface p-8">
      <p className="font-mono text-xs text-primary mb-4">
        {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
      </p>
      <h2 className="text-xl md:text-2xl font-heading font-medium mb-8 leading-snug">{question.text}</h2>
      <div className="grid grid-cols-3 gap-3">
        {OPTIONS.map((opt) => {
          const isSelected = selected === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onAnswer(opt.value)}
              aria-pressed={isSelected}
              className={`rounded-lg border px-4 py-3 text-sm font-medium transition-colors ${
                isSelected
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border bg-background text-foreground/80 hover:border-primary/50 hover:text-foreground"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

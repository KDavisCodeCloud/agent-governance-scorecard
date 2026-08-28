"use client";

import { useState } from "react";

export function EmailCaptureForm({ sessionId }: { sessionId: string }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setErrorMessage("");
    try {
      const res = await fetch("/api/send-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, email }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Something went wrong sending your results.");
      }
      setStatus("sent");
    } catch (err) {
      setStatus("error");
      setErrorMessage((err as Error).message);
    }
  }

  if (status === "sent") {
    return <p className="text-sm text-green font-mono">Sent -- check your inbox.</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@company.com"
        className="flex-1 rounded-lg border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-foreground/40 focus:border-primary focus:outline-none"
      />
      <button
        type="submit"
        disabled={status === "sending"}
        className="rounded-lg bg-primary px-5 py-3 text-sm font-medium text-background hover:bg-primary-strong transition-colors disabled:opacity-50"
      >
        {status === "sending" ? "Sending..." : "Download full findings"}
      </button>
      {status === "error" && <p className="text-xs text-red sm:self-center">{errorMessage}</p>}
    </form>
  );
}

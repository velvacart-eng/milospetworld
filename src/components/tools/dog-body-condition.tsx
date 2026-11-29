"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

interface Answer {
  label: string;
  score: number; // 1 = too thin, 5 = ideal, 9 = obese
}

const QUESTIONS: { key: string; title: string; options: Answer[] }[] = [
  {
    key: "ribs",
    title: "Can you feel your dog's ribs?",
    options: [
      { label: "Ribs very visible and easy to see", score: 1 },
      { label: "Ribs easily felt, no fat cover", score: 3 },
      { label: "Ribs felt with slight fat cover", score: 5 },
      { label: "Ribs hard to feel under fat", score: 7 },
      { label: "Can't feel ribs at all", score: 9 },
    ],
  },
  {
    key: "waist",
    title: "Look at your dog from above — is there a waist behind the ribs?",
    options: [
      { label: "Severely tucked — almost an hourglass", score: 1 },
      { label: "Slight waist visible", score: 3 },
      { label: "Clear waist visible", score: 5 },
      { label: "Waist barely visible", score: 7 },
      { label: "No waist — straight or bulging sides", score: 9 },
    ],
  },
  {
    key: "tuck",
    title: "Look from the side — is there an abdominal tuck (upward curve behind ribs)?",
    options: [
      { label: "Severe tuck", score: 1 },
      { label: "Slight tuck", score: 3 },
      { label: "Moderate tuck", score: 5 },
      { label: "Minimal tuck", score: 7 },
      { label: "No tuck — belly hangs level or lower", score: 9 },
    ],
  },
];

function verdict(score: number) {
  if (score <= 3)
    return {
      label: "Underweight",
      advice:
        "Talk to your vet — unintentional weight loss can signal health issues. If your vet clears it, increase food ~10–15% and check you're feeding enough for your dog's life stage.",
      tone: "text-amber-700 bg-amber-50 border-amber-200",
    };
  if (score <= 5)
    return {
      label: "Ideal",
      advice:
        "Your dog is at a healthy weight. Keep portions consistent, weigh monthly, and adjust if you notice drift. Remember treats count toward daily calories.",
      tone: "text-green-700 bg-green-50 border-green-200",
    };
  if (score <= 7)
    return {
      label: "Overweight",
      advice:
        "A modest reduction of ~10–20% of daily calories, plus slightly longer walks, typically reverses this over months. Crash diets are unsafe — aim for ~1–2% body weight loss per week.",
      tone: "text-orange-700 bg-orange-50 border-orange-200",
    };
  return {
    label: "Obese",
    advice:
        "Please involve your vet — obesity shortens lifespan and worsens joint disease, diabetes and breathing problems. Your vet can design a safe weight-loss plan and rule out medical causes.",
    tone: "text-red-700 bg-red-50 border-red-200",
  };
}

export function DogBodyCondition() {
  const [answers, setAnswers] = useState<Record<string, number | null>>({});
  const done = QUESTIONS.every((q) => answers[q.key] != null);
  const avg = done
    ? Math.round((QUESTIONS.reduce((s, q) => s + (answers[q.key] ?? 5), 0) / QUESTIONS.length) * 10) / 10
    : null;
  const v = avg != null ? verdict(avg) : null;

  return (
    <div className="rounded-[var(--radius-card)] border border-border bg-white p-6 shadow-[var(--shadow-card)]">
      <div className="space-y-6">
        {QUESTIONS.map((q) => (
          <fieldset key={q.key}>
            <legend className="text-sm font-semibold text-charcoal">{q.title}</legend>
            <div className="mt-2 space-y-1.5">
              {q.options.map((o) => (
                <label
                  key={o.label}
                  className={cn(
                    "flex cursor-pointer items-start gap-2.5 rounded-[var(--radius-control)] border px-3 py-2 text-sm transition",
                    answers[q.key] === o.score
                      ? "border-primary bg-primary-soft/50 text-charcoal"
                      : "border-border text-muted-foreground hover:border-primary/40",
                  )}
                >
                  <input
                    type="radio"
                    name={q.key}
                    className="mt-0.5 accent-[var(--color-primary)]"
                    checked={answers[q.key] === o.score}
                    onChange={() => setAnswers((a) => ({ ...a, [q.key]: o.score }))}
                  />
                  {o.label}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>

      {v && avg != null && (
        <div className={cn("mt-6 rounded-[var(--radius-card)] border px-5 py-4", v.tone)}>
          <p className="text-lg font-bold">
            Estimated score: {avg}/9 — {v.label}
          </p>
          <p className="mt-2 text-sm leading-relaxed">{v.advice}</p>
        </div>
      )}

      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
        Body Condition Score (BCS) is the standard 1–9 scale vets use — 4–5 is ideal. This tool
        is an estimate for home monitoring; your vet can give a precise score at check-ups.
        Long-coated breeds are harder to assess — go by feel, not just looks.
      </p>
    </div>
  );
}

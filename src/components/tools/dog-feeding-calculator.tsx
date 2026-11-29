"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

const STAGES = [
  { value: "puppy", label: "Puppy (under 12 months)", factor: 2.5 },
  { value: "adult", label: "Adult (1–7 years)", factor: 1.6 },
  { value: "senior", label: "Senior (7+ years)", factor: 1.4 },
] as const;

const ACTIVITIES = [
  { value: "low", label: "Low — mostly resting, short walks", factor: 0.85 },
  { value: "moderate", label: "Moderate — daily walks, some play", factor: 1.0 },
  { value: "high", label: "High — working dog, lots of exercise", factor: 1.3 },
] as const;

const NEUTER = [
  { value: "neutered", label: "Neutered / spayed", factor: 1.0 },
  { value: "intact", label: "Entire (not neutered)", factor: 1.15 },
] as const;

export function DogFeedingCalculator() {
  const [weight, setWeight] = useState("15");
  const [stage, setStage] = useState<string>("adult");
  const [activity, setActivity] = useState<string>("moderate");
  const [neuter, setNeuter] = useState<string>("neutered");

  const kg = parseFloat(weight) || 0;
  const stageF = STAGES.find((s) => s.value === stage)?.factor ?? 1.6;
  const actF = ACTIVITIES.find((a) => a.value === activity)?.factor ?? 1;
  const neuterF = NEUTER.find((n) => n.value === neuter)?.factor ?? 1;

  // RER = 70 * kg^0.75 ; DER = RER * life-stage factor * activity * neuter
  const rer = kg > 0 ? 70 * Math.pow(kg, 0.75) : 0;
  const kcal = Math.round(rer * stageF * actF * neuterF);
  // Approx cups for a typical ~350 kcal/100 g dry food (≈3.5 kcal/g)
  const grams = kcal > 0 ? Math.round(kcal / 3.5) : 0;
  const cups = grams > 0 ? (grams / 40).toFixed(1) : "0"; // ~40 g per cup

  return (
    <div className="rounded-[var(--radius-card)] border border-border bg-white p-6 shadow-[var(--shadow-card)]">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-charcoal">Ideal body weight (kg)</span>
          <Input type="number" min={1} max={90} step={0.5} value={weight} onChange={(e) => setWeight(e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-charcoal">Life stage</span>
          <Select value={stage} onChange={(e) => setStage(e.target.value)}>
            {STAGES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </Select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-charcoal">Activity level</span>
          <Select value={activity} onChange={(e) => setActivity(e.target.value)}>
            {ACTIVITIES.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
          </Select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-charcoal">Neutered?</span>
          <Select value={neuter} onChange={(e) => setNeuter(e.target.value)}>
            {NEUTER.map((n) => <option key={n.value} value={n.value}>{n.label}</option>)}
          </Select>
        </label>
      </div>

      {kcal > 0 && (
        <div className="mt-6 rounded-[var(--radius-card)] bg-primary-soft/60 px-5 py-4">
          <p className="text-sm text-muted-foreground">Estimated daily needs</p>
          <p className="mt-1 text-3xl font-bold text-charcoal">
            {kcal.toLocaleString()} <span className="text-lg font-semibold">kcal/day</span>
          </p>
          <p className="mt-2 text-sm text-charcoal/80">
            ≈ {grams.toLocaleString()} g of food ≈ {cups} cups of a typical 350 kcal/100 g kibble,
            split across 2 meals.
          </p>
        </div>
      )}

      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
        Estimate only — every food has a different calorie density, so check the kcal/kg on
        your bag and divide. Puppies need frequent meals and grow rapidly; seniors often
        need fewer calories. Treats should stay under 10% of daily calories. For weight
        loss, your vet may recommend ~80% of maintenance. When in doubt, ask your vet.
      </p>
    </div>
  );
}

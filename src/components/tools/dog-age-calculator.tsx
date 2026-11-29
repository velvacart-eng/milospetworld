"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

const SIZES = [
  { value: "small", label: "Small (under 10 kg adult)", perYear: 4.5 },
  { value: "medium", label: "Medium (10–25 kg adult)", perYear: 5.5 },
  { value: "large", label: "Large (25–45 kg adult)", perYear: 6.5 },
  { value: "giant", label: "Giant (over 45 kg adult)", perYear: 7.5 },
] as const;

function humanAge(dogYears: number, perYear: number) {
  if (dogYears <= 0) return 0;
  if (dogYears <= 1) return dogYears * 15;
  if (dogYears <= 2) return 15 + (dogYears - 1) * 9;
  return 24 + (dogYears - 2) * perYear;
}

function lifeStage(age: number) {
  if (age < 1) return "Puppy — rapid growth, frequent vet visits, lots of training and socialisation.";
  if (age < 3) return "Young adult — peak energy; consistent exercise and training.";
  if (age < 7) return "Adult — maintenance mode; watch weight and dental health.";
  if (age < 10) return "Senior — more vet check-ups, joint care, possibly diet changes.";
  return "Geriatric — comfort, mobility support and quality-of-life focus.";
}

export function DogAgeCalculator() {
  const [years, setYears] = useState("3");
  const [months, setMonths] = useState("0");
  const [size, setSize] = useState<string>("medium");

  const y = Math.max(0, Math.min(30, parseFloat(years) || 0));
  const m = Math.max(0, Math.min(11, parseFloat(months) || 0));
  const dogAge = y + m / 12;
  const perYear = SIZES.find((s) => s.value === size)?.perYear ?? 5.5;
  const human = humanAge(dogAge, perYear);
  const stage = lifeStage(dogAge);

  return (
    <div className="rounded-[var(--radius-card)] border border-border bg-white p-6 shadow-[var(--shadow-card)]">
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-charcoal">Dog age — years</span>
          <Input type="number" min={0} max={30} value={years} onChange={(e) => setYears(e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-charcoal">Plus months</span>
          <Input type="number" min={0} max={11} value={months} onChange={(e) => setMonths(e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-charcoal">Expected adult size</span>
          <Select value={size} onChange={(e) => setSize(e.target.value)}>
            {SIZES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </Select>
        </label>
      </div>

      <div className="mt-6 rounded-[var(--radius-card)] bg-primary-soft/60 px-5 py-4">
        <p className="text-sm text-muted-foreground">Your dog is roughly</p>
        <p className="mt-1 text-3xl font-bold text-charcoal">
          {human < 1 ? "under 1" : Math.round(human)} <span className="text-lg font-semibold">human years old</span>
        </p>
        <p className="mt-3 text-sm leading-relaxed text-charcoal/80">{stage}</p>
      </div>

      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
        This is an approximation — the “dog years” formula is a simplification. Smaller dogs
        generally live longer than giant breeds, which is why size matters. The first two years
        age fastest; after that each year adds fewer human-equivalent years.
      </p>
    </div>
  );
}

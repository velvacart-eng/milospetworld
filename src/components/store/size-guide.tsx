"use client";

import { useState } from "react";

type SizeRow = {
  size: string;
  chest: string;
  neck: string;
  weight: string;
  breeds: string[];
};

const SIZE_GUIDES: Record<string, SizeRow[]> = {
  "pet-harness-luxury-dog-leash-set-chest-dog-nylon-camouflage--066496": [
    {
      size: "S",
      chest: "50–78 cm / 20–31 in",
      neck: "35–53 cm / 14–21 in",
      weight: "8–16 kg / 18–35 lb",
      breeds: [
        "Beagle",
        "Boston Terrier",
        "Cocker Spaniel",
        "Corgi",
        "Dachshund",
        "French Bulldog",
        "Jack Russell Terrier",
        "Miniature Schnauzer",
        "Pug",
        "Shetland Sheepdog",
        "Shih Tzu",
      ],
    },
    {
      size: "M",
      chest: "55–83 cm / 22–33 in",
      neck: "40–55 cm / 16–22 in",
      weight: "14–23 kg / 30–50 lb",
      breeds: [
        "American Pit Bull Terrier",
        "Australian Shepherd",
        "Basset Hound",
        "Border Collie",
        "Brittany",
        "English Bulldog",
        "English Springer Spaniel",
        "Shar-Pei",
        "Staffordshire Bull Terrier",
      ],
    },
    {
      size: "L",
      chest: "60–93 cm / 24–37 in",
      neck: "45–73 cm / 18–29 in",
      weight: "20–36 kg / 45–80 lb",
      breeds: [
        "Airedale Terrier",
        "Belgian Malinois",
        "Boxer",
        "Dalmatian",
        "Doberman Pinscher",
        "German Shorthaired Pointer",
        "Golden Retriever",
        "Labrador Retriever",
        "Rhodesian Ridgeback",
        "Siberian Husky",
        "Standard Poodle",
        "Vizsla",
        "Weimaraner",
      ],
    },
    {
      size: "XL",
      chest: "66–106 cm / 26–42 in",
      neck: "50–78 cm / 20–31 in",
      weight: "34–61 kg / 75–135 lb",
      breeds: [
        "Akita",
        "Alaskan Malamute",
        "Bernese Mountain Dog",
        "Cane Corso",
        "German Shepherd",
        "Great Dane",
        "Great Pyrenees",
        "Irish Wolfhound",
        "Mastiff",
        "Newfoundland",
        "Rottweiler",
        "Saint Bernard",
      ],
    },
  ],
};

export function SizeGuide({ productSlug }: { productSlug: string }) {
  const rows = SIZE_GUIDES[productSlug];
  const [breed, setBreed] = useState("");
  if (!rows) return null;

  const allBreeds = rows
    .flatMap((r) => r.breeds.map((b) => ({ breed: b, size: r.size })))
    .sort((a, b) => a.breed.localeCompare(b.breed));
  const match = allBreeds.find((b) => b.breed === breed);

  return (
    <section className="mt-4 rounded-[var(--radius-card)] border border-border bg-white p-5">
      <h2 className="text-base font-bold text-charcoal">Size guide</h2>

      <label
        htmlFor="breed-picker"
        className="mt-3 block text-xs font-semibold text-charcoal"
      >
        Find your dog&apos;s breed
      </label>
      <select
        id="breed-picker"
        value={breed}
        onChange={(e) => setBreed(e.target.value)}
        className="mt-1.5 w-full rounded-md border border-border bg-white px-3 py-2 text-sm text-charcoal"
      >
        <option value="">Choose a breed…</option>
        {allBreeds.map((b) => (
          <option key={b.breed} value={b.breed}>
            {b.breed}
          </option>
        ))}
      </select>
      {match && (
        <p className="mt-2 rounded-md bg-primary-soft/50 px-3 py-2 text-sm font-semibold text-charcoal">
          Recommended: size {match.size} for a {match.breed} — confirm with a
          tape measure before ordering.
        </p>
      )}
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        Breed not listed, or your dog is a mix? Measure the widest part of the
        chest behind the front legs and use the chart below. Toy breeds under
        ~8 kg are too small for this harness.
      </p>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-border text-charcoal">
              <th className="py-1.5 pr-2 font-bold">Size</th>
              <th className="py-1.5 pr-2 font-bold">Chest</th>
              <th className="py-1.5 pr-2 font-bold">Neck</th>
              <th className="py-1.5 font-bold">Weight</th>
            </tr>
          </thead>
          <tbody className="text-muted-foreground">
            {rows.map((r) => (
              <tr
                key={r.size}
                className={`border-b border-border/50 last:border-0 ${
                  match?.size === r.size ? "bg-primary-soft/50" : ""
                }`}
              >
                <td className="py-1.5 pr-2 font-semibold text-charcoal">
                  {r.size}
                </td>
                <td className="py-1.5 pr-2">{r.chest}</td>
                <td className="py-1.5 pr-2">{r.neck}</td>
                <td className="py-1.5">{r.weight}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        Between sizes? Size up — straps are fully adjustable. A correct fit
        lets you slide two fingers under each strap.
      </p>
    </section>
  );
}

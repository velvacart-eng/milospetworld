"use client";

import { useState } from "react";

/**
 * Per-product fit & selection guides. Keyed by product slug — a product only
 * renders the card when it has an entry here. Two shapes:
 *  - `table` + optional `breeds` → measurement chart (+ breed picker)
 *  - `notes` only → how-to-choose guidance (plugs, dimensions, versions)
 * Charts are typical industry fits for the product type; confirm against the
 * supplier spec when available.
 */

type Guide = {
  title: string;
  /** Shown before the table/notes — e.g. how to measure. */
  intro?: string;
  table?: { headers: string[]; rows: string[][] };
  /** Enables the breed → size picker. Maps each size to example breeds. */
  breeds?: { size: string; breeds: string[] }[];
  /** Bullet guidance lines (plugs, dimensions, versions). */
  notes?: string[];
  /** Closing line — sizing fallback, safety note, etc. */
  foot?: string;
};

const BODY_CHART = {
  headers: ["Size", "Chest girth", "Neck girth", "Dog weight"],
  rows: [
    ["XS", "30–40 cm / 12–16 in", "20–30 cm / 8–12 in", "2–5 kg / 4–11 lb"],
    ["S", "40–50 cm / 16–20 in", "28–38 cm / 11–15 in", "5–10 kg / 11–22 lb"],
    ["M", "50–65 cm / 20–26 in", "35–45 cm / 14–18 in", "10–20 kg / 22–44 lb"],
    ["L", "65–80 cm / 26–31 in", "42–52 cm / 17–20 in", "20–32 kg / 44–70 lb"],
    ["XL", "80–100 cm / 31–39 in", "50–62 cm / 20–24 in", "32–45 kg / 70–99 lb"],
  ],
};

const NECK_CHART_SML = {
  headers: ["Size", "Neck girth", "Fits"],
  rows: [
    ["S", "25–35 cm / 10–14 in", "Small dogs — Dachshund, Pug, Shih Tzu"],
    ["M", "32–45 cm / 13–18 in", "Medium — Beagle, Border Collie, Cocker Spaniel"],
    ["L", "42–55 cm / 17–22 in", "Large — Labrador, Golden Retriever, Shepherd"],
  ],
};

const PLUG_NOTE = [
  "Choose the plug that matches your country: US & Canada → US, Europe → EU, United Kingdom → UK, Australia/NZ → AU.",
  "The wrong plug needs a travel adapter — pick your region to avoid one.",
];

const GUIDES: Record<string, Guide> = {
  "pet-harness-luxury-dog-leash-set-chest-dog-nylon-camouflage--066496": {
    title: "Size guide",
    intro:
      "Measure the widest part of your dog's chest, just behind the front legs. Between sizes? Size up — straps are fully adjustable.",
    table: {
      headers: ["Size", "Chest", "Neck", "Weight"],
      rows: [
        ["S", "50–78 cm / 20–31 in", "35–53 cm / 14–21 in", "8–16 kg / 18–35 lb"],
        ["M", "55–83 cm / 22–33 in", "40–55 cm / 16–22 in", "14–23 kg / 30–50 lb"],
        ["L", "60–93 cm / 24–37 in", "45–73 cm / 18–29 in", "20–36 kg / 45–80 lb"],
        ["XL", "66–106 cm / 26–42 in", "50–78 cm / 20–31 in", "34–61 kg / 75–135 lb"],
      ],
    },
    breeds: [
      {
        size: "S",
        breeds: [
          "Beagle", "Boston Terrier", "Cocker Spaniel", "Corgi", "Dachshund",
          "French Bulldog", "Jack Russell Terrier", "Miniature Schnauzer",
          "Pug", "Shetland Sheepdog", "Shih Tzu",
        ],
      },
      {
        size: "M",
        breeds: [
          "American Pit Bull Terrier", "Australian Shepherd", "Basset Hound",
          "Border Collie", "Brittany", "English Bulldog",
          "English Springer Spaniel", "Shar-Pei", "Staffordshire Bull Terrier",
        ],
      },
      {
        size: "L",
        breeds: [
          "Airedale Terrier", "Belgian Malinois", "Boxer", "Dalmatian",
          "Doberman Pinscher", "German Shorthaired Pointer", "Golden Retriever",
          "Labrador Retriever", "Rhodesian Ridgeback", "Siberian Husky",
          "Standard Poodle", "Vizsla", "Weimaraner",
        ],
      },
      {
        size: "XL",
        breeds: [
          "Akita", "Alaskan Malamute", "Bernese Mountain Dog", "Cane Corso",
          "German Shepherd", "Great Dane", "Great Pyrenees", "Irish Wolfhound",
          "Mastiff", "Newfoundland", "Rottweiler", "Saint Bernard",
        ],
      },
    ],
    foot: "A correct fit lets you slide two fingers under each strap. Toy breeds under ~8 kg are too small for this harness.",
  },

  /* ── Body-fit products ───────────────────────────────────────────── */

  "pet-collar-metal-buckle-dog-collar-traction-608500": {
    title: "Size guide",
    intro:
      "Measure around your dog's neck where the collar naturally sits — snug, with two fingers of room underneath.",
    table: NECK_CHART_SML,
    foot: "Between sizes? Size up — the buckle strap adjusts within each range.",
  },

  "location-tracker-first-layer-leather-dog-pet-collar-226816": {
    title: "Size guide",
    intro:
      "Measure around your dog's neck where the collar naturally sits. The tracker unit adds a little bulk — don't size too tight.",
    table: NECK_CHART_SML,
    foot: "Between sizes? Size up — leather collars adjust within each range.",
  },

  "led-luminous-nylon-mesh-pet-collar-type-c-charging-port-wate-890048": {
    title: "Size guide",
    intro:
      "Measure around your dog's neck — snug, with two fingers of room underneath.",
    table: {
      headers: ["Size", "Neck girth", "Fits"],
      rows: [
        ["XS", "20–30 cm / 8–12 in", "Toy breeds — Chihuahua, Yorkie, Pomeranian"],
        ["S", "28–38 cm / 11–15 in", "Small — Dachshund, Pug, Jack Russell"],
        ["M", "35–45 cm / 14–18 in", "Medium — Beagle, Border Collie, Bulldog"],
        ["L", "42–52 cm / 17–20 in", "Large — Labrador, Golden, Husky"],
      ],
    },
    foot: "The LED band runs most of the collar — pick the size where your dog's neck lands mid-range.",
  },

  "dodopet-pet-chest-strap-87d4a3": {
    title: "Size guide",
    intro:
      "Measure the widest part of your dog's chest, just behind the front legs.",
    table: {
      headers: ["Size", "Chest girth", "Dog weight"],
      rows: [
        ["S", "40–50 cm / 16–20 in", "5–10 kg / 11–22 lb"],
        ["M", "50–65 cm / 20–26 in", "10–20 kg / 22–44 lb"],
        ["L", "65–80 cm / 26–31 in", "20–32 kg / 44–70 lb"],
      ],
    },
    foot: "Between sizes? Size up — the chest strap adjusts within each range.",
  },

  "suede-reflective-pet-chest-harness-vest-605568": {
    title: "Size guide",
    intro:
      "Measure the widest part of your dog's chest, just behind the front legs.",
    table: BODY_CHART,
    foot: "Between sizes? Size up — straps adjust within each range. Correct fit: two fingers under each strap.",
  },

  "pet-hand-holding-rope-vest-style-explosion-proof-reflective-050816": {
    title: "Size guide",
    intro:
      "Measure the widest part of your dog's chest, just behind the front legs.",
    table: BODY_CHART,
    foot: "Between sizes? Size up — the vest adjusts within each range.",
  },

  "pet-dog-cat-walking-multi-purpose-reflective-hand-holding-ro-611800": {
    title: "Size guide",
    intro:
      "Measure the widest part of your dog's chest, just behind the front legs.",
    table: {
      headers: ["Size", "Chest girth", "Dog weight"],
      rows: [
        ["L", "65–80 cm / 26–31 in", "20–32 kg / 44–70 lb"],
        ["XL", "80–100 cm / 31–39 in", "32–45 kg / 70–99 lb"],
      ],
    },
    foot: "This style runs for medium-to-large dogs — measure before ordering.",
  },

  "new-leather-hand-woven-round-rope-strong-dog-rope-leash-628100": {
    title: "Which size for your dog",
    intro:
      "Leash sizes are matched to dog weight — the rope gets thicker and stronger as sizes go up.",
    table: {
      headers: ["Size", "Dog weight", "Typical breeds"],
      rows: [
        ["XS", "up to 5 kg / 11 lb", "Chihuahua, Yorkie, Pomeranian"],
        ["S", "5–12 kg / 11–26 lb", "Pug, Jack Russell, Mini Dachshund"],
        ["M", "12–25 kg / 26–55 lb", "Beagle, Border Collie, Cocker Spaniel"],
        ["L", "25–40 kg / 55–88 lb", "Labrador, Golden Retriever, Boxer"],
        ["XL", "over 40 kg / 88 lb", "German Shepherd, Rottweiler, Mastiff"],
      ],
    },
    foot: "For strong pullers, choose one size up from your dog's weight.",
  },

  "pet-cooling-mat-portable-machine-washable-cooling-blanket-627500": {
    title: "Size guide",
    intro: "Your dog should be able to lie fully on the mat, stretched out.",
    table: {
      headers: ["Size", "Mat size (approx.)", "Fits"],
      rows: [
        ["M", "50 × 40 cm / 20 × 16 in", "Cats & small dogs up to ~10 kg"],
        ["L", "90 × 50 cm / 35 × 20 in", "Medium dogs 10–25 kg"],
        ["XL", "100 × 60 cm / 39 × 24 in", "Large dogs 25 kg and up"],
      ],
    },
    foot: "When in doubt, size up — more surface area means more cooling.",
  },

  "cat-small-dog-recovery-collar-cute-sunflower-neck-cone-after-216576": {
    title: "Size guide",
    intro:
      "Measure your pet's neck girth. The collar should reach just past the nose so your pet can't lick the wound.",
    table: {
      headers: ["Size", "Neck girth", "Fits"],
      rows: [
        ["XS", "16–20 cm / 6–8 in", "Kittens & toy dogs"],
        ["S", "20–25 cm / 8–10 in", "Cats & small dogs"],
        ["M", "25–30 cm / 10–12 in", "Small–medium dogs"],
        ["L", "30–35 cm / 12–14 in", "Medium dogs"],
      ],
    },
    foot: "Two fingers should fit between the collar and your pet's neck.",
  },

  "cat-muzzle-anti-bite-grooming-mask-adjustable-pet-mouth-cove-511040": {
    title: "Size guide",
    intro:
      "Measure around your cat's snout, just below the eyes, plus neck girth where the strap closes.",
    table: {
      headers: ["Size", "Snout circumference", "Fits"],
      rows: [
        ["S", "12–16 cm / 5–6 in", "Kittens & small cats up to ~3 kg"],
        ["M", "15–19 cm / 6–7.5 in", "Average cats 3–5 kg"],
        ["L", "18–22 cm / 7–9 in", "Large cats over 5 kg"],
      ],
    },
    foot: "For grooming and vet visits only — never leave a muzzled cat unsupervised.",
  },

  "anti-bite-puppy-kitten-muzzles-mask-pet-product-cat-muzzle-b-267712": {
    title: "Size guide",
    intro:
      "Measure around the snout, just below the eyes — the mask should sit snug without pressing.",
    table: {
      headers: ["Size", "Snout circumference", "Fits"],
      rows: [
        ["S", "10–14 cm / 4–5.5 in", "Kittens & toy-breed puppies"],
        ["M", "14–18 cm / 5.5–7 in", "Cats & small dogs"],
      ],
    },
    foot: "Short grooming sessions only — never leave a muzzled pet unsupervised.",
  },

  "pet-knee-pads-for-joint-injury-recovery-legs-protector-dog-t-033024": {
    title: "Size guide",
    intro:
      "Measure around your dog's leg just above the knee (stifle) while standing.",
    table: {
      headers: ["Size", "Leg circumference", "Dog weight"],
      rows: [
        ["S", "10–15 cm / 4–6 in", "up to 10 kg / 22 lb"],
        ["M", "15–20 cm / 6–8 in", "10–20 kg / 22–44 lb"],
        ["L", "20–26 cm / 8–10 in", "20–35 kg / 44–77 lb"],
        ["XL", "26–32 cm / 10–13 in", "35 kg / 77 lb and up"],
      ],
    },
    foot: "Snug but not tight — you should slide one finger under the straps.",
  },

  /* ── Plug / electrical products ──────────────────────────────────── */

  "pet-cat-dog-stainless-steel-automatic-circulation-water-disp-146240": {
    title: "Choose the right variant",
    notes: [
      ...PLUG_NOTE,
      "'Induction style' = sensor-activated flow; 'Basic' = continuous flow; 'Filter cotton set' = replacement filters.",
      "Variants marked 220V are for EU/UK/AU outlets — US/CA buyers pick the US variant.",
    ],
  },

  "pet-smart-water-dispenser-wireless-loop-rechargeable-720704": {
    title: "Choose the right variant",
    notes: [
      "Rechargeable models run cordless — no plug needed.",
      "'Eu Spec Adapter' = EU plug. US/CA buyers: pick a rechargeable variant or use a US adapter.",
    ],
  },

  "pet-water-feeder-stainless-steel-antibacterial-water-purific-231680": {
    title: "Before you order",
    notes: [
      "This model is 220V — built for EU/UK/AU outlets.",
      "US & Canada buyers need a 110V→220V step-up converter, not just a plug adapter.",
    ],
  },

  "stainless-steel-cat-and-small-flower-drinking-bowl-dog-drink-159616": {
    title: "Choose the right variant",
    notes: PLUG_NOTE,
  },

  "pet-automatic-feeder-large-capacity-smart-voice-recorder-app-473664": {
    title: "Choose the right variant",
    notes: [
      ...PLUG_NOTE,
      "Key version = button controls on the unit. App version = Wi-Fi app control + scheduling. Video version adds a camera.",
      "'Set' variants include extra accessories — check the listing photo for what's bundled.",
    ],
  },

  "pet-dog-wireless-electronic-fence-437d3f": {
    title: "Choose the right variant",
    notes: [
      ...PLUG_NOTE,
      "'One for two' / 'One for three' = kits with collars for 2 or 3 dogs. Single-dog homes only need the base kit.",
      "Coverage is a circular boundary around the transmitter — check the range spec fits your yard.",
    ],
  },

  /* ── Dimension-choice products ───────────────────────────────────── */

  "cat-tent-bed-with-removable-non-slip-soft-pad-portable-pet-t-715392": {
    title: "Which size for your pet",
    table: {
      headers: ["Option", "Outside dimensions", "Fits"],
      rows: [
        ["Small", "35 × 35 × 30 cm", "Kittens & cats up to ~4 kg"],
        ["Large", "40 × 40 × 35 cm", "Adult cats & small dogs up to ~8 kg"],
      ],
    },
    foot: "If your cat sprawls when sleeping, choose the large — most cats prefer the extra room.",
  },

  "dog-training-bite-resistant-rubber-ball-small-medium-sized-l-898752": {
    title: "Which size for your dog",
    table: {
      headers: ["Option", "Ball size", "Fits"],
      rows: [
        ["5 × 30 cm", "5 cm ball on a 30 cm rope", "Small & medium dogs"],
        ["6 × 30 cm", "6 cm ball on a 30 cm rope", "Medium & large chewers"],
      ],
    },
    foot: "For strong chewers, pick the 6 cm ball — bigger surface, harder to puncture.",
  },

  "outdoor-funny-dog-toy-stainless-steel-spring-suspension-cott-612200": {
    title: "Choose the right variant",
    notes: [
      "5 M / 10 M is the cable length — 5 m suits small yards and close-range play, 10 m gives bigger dogs more running room.",
      "Style 1–4 are color/spring combinations — pick the look you prefer.",
    ],
  },
};

export function SizeGuide({ productSlug }: { productSlug: string }) {
  const guide = GUIDES[productSlug];
  const [breed, setBreed] = useState("");
  if (!guide) return null;

  const allBreeds = (guide.breeds ?? [])
    .flatMap((r) => r.breeds.map((b) => ({ breed: b, size: r.size })))
    .sort((a, b) => a.breed.localeCompare(b.breed));
  const match = allBreeds.find((b) => b.breed === breed);

  return (
    <section className="mt-4 rounded-[var(--radius-card)] border border-border bg-white p-5">
      <h2 className="text-base font-bold text-charcoal">{guide.title}</h2>

      {allBreeds.length > 0 && (
        <>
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
        </>
      )}

      {guide.intro && (
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          {guide.intro}
        </p>
      )}

      {guide.table && (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-charcoal">
                {guide.table.headers.map((h, i) => (
                  <th
                    key={h}
                    className={`py-1.5 font-bold ${i < guide.table!.headers.length - 1 ? "pr-2" : ""}`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="text-muted-foreground">
              {guide.table.rows.map((r) => (
                <tr
                  key={r[0]}
                  className={`border-b border-border/50 last:border-0 ${
                    match?.size === r[0] ? "bg-primary-soft/50" : ""
                  }`}
                >
                  {r.map((c, i) => (
                    <td
                      key={i}
                      className={`py-1.5 ${i < r.length - 1 ? "pr-2" : ""} ${
                        i === 0 ? "font-semibold text-charcoal" : ""
                      }`}
                    >
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {guide.notes && (
        <ul className="mt-3 list-inside list-disc space-y-1.5 text-xs leading-relaxed text-muted-foreground">
          {guide.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}

      {guide.foot && (
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          {guide.foot}
        </p>
      )}
    </section>
  );
}

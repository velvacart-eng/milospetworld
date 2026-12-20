type SizeRow = {
  size: string;
  chest: string;
  neck: string;
  weight: string;
  breeds: string;
};

const SIZE_GUIDES: Record<string, SizeRow[]> = {
  "pet-harness-luxury-dog-leash-set-chest-dog-nylon-camouflage--066496": [
    {
      size: "S",
      chest: "50–78 cm / 20–31 in",
      neck: "35–53 cm / 14–21 in",
      weight: "8–16 kg / 18–35 lb",
      breeds: "Beagle, French Bulldog, Cocker Spaniel, Corgi",
    },
    {
      size: "M",
      chest: "55–83 cm / 22–33 in",
      neck: "40–55 cm / 16–22 in",
      weight: "14–23 kg / 30–50 lb",
      breeds: "Border Collie, Australian Shepherd, English Bulldog, Pit Bull",
    },
    {
      size: "L",
      chest: "60–93 cm / 24–37 in",
      neck: "45–73 cm / 18–29 in",
      weight: "20–36 kg / 45–80 lb",
      breeds: "Labrador, Golden Retriever, Boxer, Husky",
    },
    {
      size: "XL",
      chest: "66–106 cm / 26–42 in",
      neck: "50–78 cm / 20–31 in",
      weight: "34–61 kg / 75–135 lb",
      breeds: "German Shepherd, Rottweiler, Great Dane, Mastiff",
    },
  ],
};

export function SizeGuide({ productSlug }: { productSlug: string }) {
  const rows = SIZE_GUIDES[productSlug];
  if (!rows) return null;

  return (
    <section className="mt-4 rounded-[var(--radius-card)] border border-border bg-white p-5">
      <h2 className="text-base font-bold text-charcoal">Size guide</h2>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        Measure the widest part of your dog&apos;s chest, just behind the front
        legs. Between sizes? Size up — straps are fully adjustable.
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
              <tr key={r.size} className="border-b border-border/50 last:border-0">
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
      <dl className="mt-3 space-y-1.5 text-xs leading-relaxed text-muted-foreground">
        {rows.map((r) => (
          <div key={r.size} className="flex gap-2">
            <dt className="w-6 shrink-0 font-semibold text-charcoal">{r.size}</dt>
            <dd>{r.breeds}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        Breed examples are a starting point — always confirm with a tape
        measure. A correct fit lets you slide two fingers under each strap.
      </p>
    </section>
  );
}

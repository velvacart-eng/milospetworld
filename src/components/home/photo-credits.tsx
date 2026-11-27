/**
 * Photography credits — required attribution for CC BY / CC BY-SA images.
 * Licenses and source URLs are recorded in docs/free-image-manifest.json.
 */
const credits = [
  {
    label: "Homepage hero",
    title: "Golden Retriever with tennis ball",
    creator: "Scott Beckner",
    license: "CC BY 2.0",
    href: "https://commons.wikimedia.org/w/index.php?curid=2879132",
  },
  {
    label: "Training",
    title: "Golden Retriever puppy - 2010",
    creator: "epSos.de",
    license: "CC BY 2.0",
    href: "https://commons.wikimedia.org/w/index.php?curid=27942688",
  },
  {
    label: "Toys & enrichment",
    title: "Dog playing fetch park",
    creator: "Rawpixel",
    license: "CC0",
    href: "https://www.rawpixel.com/image/3283813/free-photo-image-dog-run-eat",
  },
  {
    label: "Grooming",
    title: "Dog shower, animal photography",
    creator: "Rawpixel",
    license: "CC0",
    href: "https://www.rawpixel.com/image/6025967/photo-image-public-domain-person-dog",
  },
  {
    label: "Feeding",
    title: "Dog food in a bowl",
    creator: "James Redekop",
    license: "CC BY-SA 2.0",
    href: "https://commons.wikimedia.org/w/index.php?curid=128244943",
  },
  {
    label: "Walking & travel",
    title: "Walking the dog, 7th Brigade Park",
    creator: "John Robert McPherson",
    license: "CC BY-SA 4.0",
    href: "https://commons.wikimedia.org/w/index.php?curid=88711280",
  },
  {
    label: "Smart tech",
    title: "Kippy Tracker Device",
    creator: "TudorTulok",
    license: "CC0",
    href: "https://commons.wikimedia.org/w/index.php?curid=142927998",
  },
  {
    label: "Beds & comfort",
    title: "Dog Sleeping",
    creator: "Lisa Fotios",
    license: "CC0",
    href: "https://stocksnap.io/photo/dog-sleeping-3JEC5JEU7O",
  },
] as const;

export function PhotoCredits() {
  return (
    <section className="border-t border-border bg-cream">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <details className="text-sm text-muted-foreground">
          <summary className="cursor-pointer font-semibold text-charcoal">
            Photo credits &amp; licenses
          </summary>
          <p className="mt-3 max-w-3xl leading-relaxed">
            Photography on this site is used under free licenses. Original artwork
            (logo, mascot, illustrations) is owned by {`Milo's Pet World`}.
          </p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {credits.map((c) => (
              <li key={c.label}>
                <span className="font-medium text-charcoal">{c.label}:</span>{" "}
                <a
                  href={c.href}
                  rel="noopener noreferrer"
                  className="text-primary underline-offset-2 hover:underline"
                  target="_blank"
                >
                  {c.title}
                </a>{" "}
                by {c.creator} — {c.license}
              </li>
            ))}
          </ul>
        </details>
      </div>
    </section>
  );
}

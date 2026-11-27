/**
 * Photography credits — required attribution for CC BY / CC BY-SA images.
 * Licenses verified at source (Wikimedia Commons API / source pages);
 * machine-readable record in docs/free-image-manifest.json.
 */
export const photoCredits = [
  {
    label: "Homepage hero (previous — replaced by brand artwork)",
    title: "Golden Retriever with tennis ball",
    creator: "Scott Beckner",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    href: "https://commons.wikimedia.org/wiki/File:Golden_Retriever_with_tennis_ball.jpg",
    adapted: true,
  },
  {
    label: "Training",
    title: "Golden Retriever puppy - 2010",
    creator: "epSos.de",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    href: "https://commons.wikimedia.org/wiki/File:Golden_Retriever_puppy_-_2010.jpg",
    adapted: true,
  },
  {
    label: "Toys & enrichment",
    title: "Dog with red kong",
    creator: "Hawkins",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    href: "https://commons.wikimedia.org/wiki/File:Dog_with_red_kong.jpg",
    adapted: true,
  },
  {
    label: "Grooming",
    title: "Grooming Poodle",
    creator: "daveynin",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    href: "https://commons.wikimedia.org/wiki/File:Grooming_Poodle.jpg",
    adapted: true,
  },
  {
    label: "Feeding",
    title: "Dog food in a bowl",
    creator: "James Redekop",
    license: "CC BY-SA 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0/",
    href: "https://commons.wikimedia.org/wiki/File:Dog_food_in_a_bowl.jpg",
    adapted: true,
  },
  {
    label: "Walking & travel",
    title: "Walking the dog, 7th Brigade Park",
    creator: "John Robert McPherson",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    href: "https://commons.wikimedia.org/wiki/File:Walking_the_dog_7th_Brigade_Park_Chermside_P1040698.jpg",
    adapted: true,
  },
  {
    label: "Smart tech",
    title: "Kippy Tracker Device",
    creator: "TudorTulok",
    license: "CC0 1.0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    href: "https://commons.wikimedia.org/wiki/File:Kippy_Tracker_Device.jpg",
    adapted: true,
  },
  {
    label: "Beds & comfort",
    title: "Dog Sleeping",
    creator: "Lisa Fotios",
    license: "CC0 1.0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    href: "https://stocksnap.io/photo/dog-sleeping-3JEC5JEU7O",
    adapted: true,
  },
] as const;

export function PhotoCreditList() {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {photoCredits.map((c) => (
        <li key={c.label} className="text-sm text-muted-foreground">
          <span className="font-medium text-charcoal">{c.label}:</span>{" "}
          <a
            href={c.href}
            rel="noopener noreferrer"
            className="text-primary underline-offset-2 hover:underline"
            target="_blank"
          >
            {c.title}
          </a>{" "}
          by {c.creator} —{" "}
          <a
            href={c.licenseUrl}
            rel="noopener noreferrer"
            className="text-primary underline-offset-2 hover:underline"
            target="_blank"
          >
            {c.license}
          </a>
          {c.adapted && " (resized for web)"}
        </li>
      ))}
    </ul>
  );
}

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
          <div className="mt-4">
            <PhotoCreditList />
          </div>
        </details>
      </div>
    </section>
  );
}

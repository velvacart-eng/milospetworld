# Editorial Policy

_Public summary lives at `/editorial-policy`. This is the internal source
document — keep the public page in sync._

## Never fabricate

Reviews, testimonials, sales statistics, bestseller rankings, ratings,
search volumes, affiliate conversion rates, expert credentials, veterinary
endorsements, product testing experience, research citations, product
prices.

If we haven't tested it, we say "based on owner feedback and published
specs" — we do not imply hands-on experience we don't have.

## Hard gates

1. **Human approval** — AI-assisted drafts cannot publish without editor sign-off.
2. **Safety** — unresolved critical safety concerns block recommendations.
3. **Claims typing** — every claim is labeled manufacturer claim /
   independent fact / customer opinion / editorial interpretation / unknown.
4. **Humane training** — dog training content prioritizes reward-based,
   force-free methods. Aversive-method products get explicit caution notes.

## Assessments (SPEC-05)

- A product assessment is published `content_items` content
  (`kind = 'product_assessment'`) plus a structured profile frozen to the
  exact approved version — see `docs/PRODUCT_ASSESSMENTS.md` and
  `docs/ASSESSMENT_PUBLICATION.md`.
- Verdicts, scores and "evidence"/"interpretation" labels must match the
  underlying citations. `basis: "interpretation"` entries are rendered
  with an explicit editorial-judgement label.
- Numerical scores appear only for complete, evidence-sufficient
  assessments — insufficient evidence means no score, never a guessed one.
- Unresolved critical safety flags remove published assessments
  immediately; there is no grace period.
- AI-assisted imagery (SPEC-05A) is lifestyle/editorial artwork only —
  it never represents the product itself, a customer, a vet, or a
  hands-on test, and never replaces authentic product photography.

## Assets & sources

- Only authorized product images (manufacturer press kits with permission,
  licensed stock, our own photography).
- Only permitted source material — respect robots.txt, ToS, paywalls.
- No unauthorized pet photography; Milo artwork comes from approved brand assets.

## Commerce independence

- Scores and rankings never consider commission rates.
- Products that don't pay still get covered when they're the right pick.
- Sponsored placements (future) are labeled and never mixed into editorial.

## Corrections

Errors are fixed promptly with a dated correction note. Material corrections
are logged with reason and date.

## Tone

Warm, direct, premium-but-approachable. Write like a knowledgeable friend,
not a spec sheet or a hype blog.

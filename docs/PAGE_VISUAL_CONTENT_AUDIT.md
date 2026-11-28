# Page Visual & Content Audit — Milo's Pet World

Generated: 2026-11-28T12:24:04.394Z · Source data: `docs/audit-dump.json` (script: `scripts/audit-public-pages.mjs`)

## 1. Executive summary

| Metric | Count |
|---|---|
| Public products | 35 |
| Published guides/articles | 17 (9 buying guides, 8 educational) |
| Published comparisons | 6 |
| Product assessments | 35 (1:1 with products) |
| Shop-by-need pages | 12 |
| Brand pages | 25 |
| Category pages | 7 |
| Breed profiles | 10 |
| Journal articles | **0 — /journal renders empty state** |
| Products with editorial_score | **0 / 35** |
| Product cover images returning non-200 | 0 / 35 checked |

## 2. Root-cause findings (imagery)

**Product images are NOT broken.** All 35 products have `image_bucket/image_path` set to `brand-assets/editorial/covers/<slug>.svg` in Supabase Storage; every URL HEAD-checked returns 200. The perceived 'missing images' are **generic per-slug SVG covers**, not SKU photography — they render correctly but look placeholder-like.

**Guide artwork gap is real:** `coverFor()` in `src/app/(public)/guides/page.tsx` only returns an image when `GUIDE_CONTEXT[slug]` exists AND `licensedPhotosEnabled()` is true. Only **5 of 17 guides** have `GUIDE_CONTEXT` entries — the other **12 render with no cover at all** and also lose category/related-guide linkage on the article page.

**Scores missing:** `products.editorial_score` is NULL for all 35 products. The rubric tables (`editorial_assessment_scores`, `commercial_assessment_scores`) exist (migration 0009) but no overall score has been populated — score UI is correctly hidden rather than showing fake numbers.

**Comparison covers:** no dedicated comparison artwork detected; comparison index/detail rely on typography.

**Breed imagery:** intentional deterministic SVG editorial cards (`breed-card.tsx`), documented as placeholder pending licensed photography.

## 3. Page inventory

### 3.1 Static & hub pages

| URL | Title | Status / notes |
|---|---|---|
| `/` | Homepage | OK — see section 4 for imagery gaps |
| `/dogs` | All categories hub | OK — see section 4 for imagery gaps |
| `/products` | Product catalogue | OK — see section 4 for imagery gaps |
| `/training` | Training hub | OK — see section 4 for imagery gaps |
| `/compare` | Comparisons index | OK — see section 4 for imagery gaps |
| `/guides` | Buying guides index | OK — see section 4 for imagery gaps |
| `/journal` | Journal index | OK — see section 4 for imagery gaps |
| `/shop-by-need` | Shop by Need index | OK — see section 4 for imagery gaps |
| `/brands` | Brands index | OK — see section 4 for imagery gaps |
| `/dog-breeds` | Breed discovery hub | OK — see section 4 for imagery gaps |
| `/tools` | Tools index | OK — see section 4 for imagery gaps |
| `/tools/dog-product-finder` | Dog Product Finder | OK — see section 4 for imagery gaps |
| `/best` | Best-of editorial page | OK — see section 4 for imagery gaps |
| `/about` | About | OK — see section 4 for imagery gaps |
| `/meet-milo` | Meet Milo | OK — see section 4 for imagery gaps |
| `/editorial-policy` | Editorial policy | OK — see section 4 for imagery gaps |
| `/how-we-research` | How we research | OK — see section 4 for imagery gaps |
| `/affiliate-disclosure` | Affiliate disclosure | OK — see section 4 for imagery gaps |
| `/contact` | Contact | OK — see section 4 for imagery gaps |
| `/privacy-policy` | Privacy policy | OK — see section 4 for imagery gaps |
| `/terms` | Terms | OK — see section 4 for imagery gaps |
| `/cookie-policy` | Cookie policy | OK — see section 4 for imagery gaps |
| `/photo-credits` | Photo credits | OK — see section 4 for imagery gaps |

### 3.2 Category pages (`/dogs/[category]`)

| URL | Category | Header image | Notes |
|---|---|---|---|
| `/dogs/beds-comfort` | Beds & Comfort | `/images/categories/beds-comfort.jpg` | Low-res stock; upgrade per manifest |
| `/dogs/feeding` | Feeding & Hydration | `/images/categories/feeding.jpg` | Low-res stock; upgrade per manifest |
| `/dogs/grooming` | Grooming & Hygiene | `/images/categories/grooming.jpg` | Low-res stock; upgrade per manifest |
| `/dogs/smart-tech` | Smart Pet Technology | `/images/categories/smart-tech.jpg` | Low-res stock; upgrade per manifest |
| `/dogs/toys-enrichment` | Toys & Enrichment | `/images/categories/toys-enrichment.jpg` | Low-res stock; upgrade per manifest |
| `/dogs/training` | Training | `/images/categories/training.jpg` | Low-res stock; upgrade per manifest |
| `/dogs/walking-travel` | Walking & Travel | `/images/categories/walking-travel.jpg` | Low-res stock; upgrade per manifest |

### 3.3 Product pages (`/products/[slug]` + `/assessment`)

| URL | Product | Type | Category | Score | Cover | Assessment |
|---|---|---|---|---|---|---|
| `/products/three-lost-dogs-academy` | 3 Lost Dogs Academy | digital | training | none | SVG cover (200) | `/products/three-lost-dogs-academy/assessment` published |
| `/products/k9-of-mine-30-things` | 30 Things to Teach Your Dog in 30 Days (K9 of Mine) | digital | training | none | SVG cover (200) | `/products/k9-of-mine-30-things/assessment` published |
| `/products/brain-training-for-dogs` | Brain Training for Dogs | digital | training | none | SVG cover (200) | `/products/brain-training-for-dogs/assessment` published |
| `/products/chuckit-indoor-roller` | Chuckit! Indoor Roller | physical | toys-enrichment | none | SVG cover (200) | `/products/chuckit-indoor-roller/assessment` published |
| `/products/chuckit-ultra-ball` | Chuckit! Ultra Ball | physical | toys-enrichment | none | SVG cover (200) | `/products/chuckit-ultra-ball/assessment` published |
| `/products/chuckit-ultra-ball-launcher` | Chuckit! Ultra Ball Launcher | physical | toys-enrichment | none | SVG cover (200) | `/products/chuckit-ultra-ball-launcher/assessment` published |
| `/products/dogmantics-academy` | Dogmantics Dog Training Academy | digital | training | none | SVG cover (200) | `/products/dogmantics-academy/assessment` published |
| `/products/dunbar-academy` | Dunbar Academy | digital | training | none | SVG cover (200) | `/products/dunbar-academy/assessment` published |
| `/products/fenzi-dog-sports-academy` | Fenzi Dog Sports Academy | digital | training | none | SVG cover (200) | `/products/fenzi-dog-sports-academy/assessment` published |
| `/products/fi-series-3-gps-collar` | Fi Series 3 GPS Dog Collar | physical | smart-tech | none | SVG cover (200) | `/products/fi-series-3-gps-collar/assessment` published |
| `/products/four-paws-nail-clippers` | Four Paws Nail Trimmer | physical | grooming | none | SVG cover (200) | `/products/four-paws-nail-clippers/assessment` published |
| `/products/hertzko-self-cleaning-slicker-brush` | Hertzko Self-Cleaning Slicker Brush | physical | grooming | none | SVG cover (200) | `/products/hertzko-self-cleaning-slicker-brush/assessment` published |
| `/products/k-and-h-cooling-pet-bed` | K&H Pet Products Cooling Pet Pad | physical | beds-comfort | none | SVG cover (200) | `/products/k-and-h-cooling-pet-bed/assessment` published |
| `/products/k-and-h-orthopedic-bolster-bed` | K&H Pet Products Orthopedic Bolster Bed | physical | beds-comfort | none | SVG cover (200) | `/products/k-and-h-orthopedic-bolster-bed/assessment` published |
| `/products/k9-training-institute` | K9 Training Institute — Total Transformation Masterclass | digital | training | none | SVG cover (200) | `/products/k9-training-institute/assessment` published |
| `/products/kong-classic-dog-toy` | KONG Classic Dog Toy | physical | toys-enrichment | none | SVG cover (200) | `/products/kong-classic-dog-toy/assessment` published |
| `/products/kong-flyer` | KONG Flyer | physical | toys-enrichment | none | SVG cover (200) | `/products/kong-flyer/assessment` published |
| `/products/kong-wobbler` | KONG Wobbler | physical | toys-enrichment | none | SVG cover (200) | `/products/kong-wobbler/assessment` published |
| `/products/kong-wubba` | KONG Wubba | physical | toys-enrichment | none | SVG cover (200) | `/products/kong-wubba/assessment` published |
| `/products/kurgo-tru-fit-smart-harness` | Kurgo Tru-Fit Smart Harness | physical | walking-travel | none | SVG cover (200) | `/products/kurgo-tru-fit-smart-harness/assessment` published |
| `/products/lickimat` | LickiMat Classic | physical | feeding | none | SVG cover (200) | `/products/lickimat/assessment` published |
| `/products/nina-ottosson-dog-brick` | Nina Ottosson Dog Brick Puzzle Toy | physical | toys-enrichment | none | SVG cover (200) | `/products/nina-ottosson-dog-brick/assessment` published |
| `/products/outward-hound-fun-feeder-slo-bowl` | Outward Hound Fun Feeder Slo Bowl | physical | feeding | none | SVG cover (200) | `/products/outward-hound-fun-feeder-slo-bowl/assessment` published |
| `/products/outward-hound-hide-a-squirrel` | Outward Hound Hide A Squirrel | physical | toys-enrichment | none | SVG cover (200) | `/products/outward-hound-hide-a-squirrel/assessment` published |
| `/products/petmate-replendish-gravity-feeder` | Petmate Replendish Gravity Feeder | physical | feeding | none | SVG cover (200) | `/products/petmate-replendish-gravity-feeder/assessment` published |
| `/products/petsafe-clik-r-clicker` | PetSafe Clik-R Clicker Trainer | physical | training | none | SVG cover (200) | `/products/petsafe-clik-r-clicker/assessment` published |
| `/products/petsafe-easy-walk-harness` | PetSafe Easy Walk Harness | physical | walking-travel | none | SVG cover (200) | `/products/petsafe-easy-walk-harness/assessment` published |
| `/products/petsafe-gentle-leader-headcollar` | PetSafe Gentle Leader Headcollar | physical | training | none | SVG cover (200) | `/products/petsafe-gentle-leader-headcollar/assessment` published |
| `/products/petsafe-healthy-pet-simply-feed` | PetSafe Healthy Pet Simply Feed | physical | smart-tech | none | SVG cover (200) | `/products/petsafe-healthy-pet-simply-feed/assessment` published |
| `/products/pupford-academy` | Pupford Academy+ | digital | training | none | SVG cover (200) | `/products/pupford-academy/assessment` published |
| `/products/ruffwear-front-range-harness` | Ruffwear Front Range Harness | physical | walking-travel | none | SVG cover (200) | `/products/ruffwear-front-range-harness/assessment` published |
| `/products/spiritdog-training` | SpiritDog Training | digital | training | none | SVG cover (200) | `/products/spiritdog-training/assessment` published |
| `/products/trixie-activity-flip-board` | Trixie Two-in-One Activity Flip Board | physical | toys-enrichment | none | SVG cover (200) | `/products/trixie-activity-flip-board/assessment` published |
| `/products/west-paw-toppl` | West Paw Zogoflex Toppl | physical | toys-enrichment | none | SVG cover (200) | `/products/west-paw-toppl/assessment` published |
| `/products/woofz` | Woofz Dog Training App | digital | training | none | SVG cover (200) | `/products/woofz/assessment` published |

### 3.4 Guides (`/guides/[slug]`)

| URL | Title | Kind | Cover art | GUIDE_CONTEXT |
|---|---|---|---|---|
| `/guides/best-automatic-pet-feeders` | Best Automatic Pet Feeders for Dogs | buying_guide | **none** | **MISSING** |
| `/guides/best-dog-puzzle-toys-for-mental-stimulation` | Best Dog Puzzle Toys for Mental Stimulation | buying_guide | **none** | **MISSING** |
| `/guides/best-fetch-toys-for-dogs` | Best Fetch Toys for Dogs: Balls, Discs & Launchers | buying_guide | **none** | **MISSING** |
| `/guides/essential-dog-grooming-tools-for-home-use` | Essential Dog Grooming Tools for Home Use | buying_guide | category photo (shared) | yes |
| `/guides/essential-puppy-supplies-new-dog-owners` | Essential Puppy Supplies for New Dog Owners | buying_guide | category photo (shared) | yes |
| `/guides/how-to-choose-a-comfortable-dog-bed` | How to Choose a Comfortable Dog Bed | buying_guide | category photo (shared) | yes |
| `/guides/how-to-choose-a-no-pull-dog-harness` | How to Choose a No-Pull Dog Harness | buying_guide | **none** | **MISSING** |
| `/guides/how-to-choose-an-online-dog-training-program` | How to Choose an Online Dog Training Program | buying_guide | **none** | **MISSING** |
| `/guides/how-to-choose-the-right-dog-harness` | How to Choose the Right Dog Harness | buying_guide | category photo (shared) | yes |
| `/guides/crate-training-your-dog` | Crate Training Your Dog: A Step-by-Step Guide | educational_guide | **none** | **MISSING** |
| `/guides/house-training-a-puppy-guide` | House Training a Puppy: A Complete Guide | educational_guide | **none** | **MISSING** |
| `/guides/how-much-exercise-does-my-dog-need` | How Much Exercise Does My Dog Need? | educational_guide | **none** | **MISSING** |
| `/guides/how-to-keep-your-dog-mentally-stimulated` | How to Keep Your Dog Mentally Stimulated | educational_guide | category photo (shared) | yes |
| `/guides/how-to-stop-leash-pulling` | How to Stop Leash Pulling: A Reward-Based Approach | educational_guide | **none** | **MISSING** |
| `/guides/positive-reinforcement-vs-dominance-training` | Positive Reinforcement vs Dominance Training: What's the Science? | educational_guide | **none** | **MISSING** |
| `/guides/reading-dog-body-language` | Reading Dog Body Language: A Practical Guide | educational_guide | **none** | **MISSING** |
| `/guides/separation-anxiety-in-dogs` | Separation Anxiety in Dogs: Signs, Causes & Management | educational_guide | **none** | **MISSING** |

### 3.5 Comparisons (`/compare/[slug]`)

| URL | Title |
|---|---|
| `/compare/best-dog-harnesses-compared` | Best Dog Harnesses Compared: Ruffwear, Kurgo, PetSafe & Gentle Leader |
| `/compare/best-puzzle-toys-for-dogs-compared` | Best Puzzle Toys for Dogs Compared: Nina Ottosson, KONG Wobbler & More |
| `/compare/durable-fetch-and-enrichment-toys` | Durable Fetch & Enrichment Toys Compared: KONG, Chuckit! & West Paw |
| `/compare/kong-classic-vs-west-paw-toppl` | KONG Classic vs West Paw Toppl: Which Treat Toy Wins? |
| `/compare/online-dog-training-programs-compared` | Online Dog Training Programs Compared: Brain Training, K9 of Mine, SpiritDog & K9TI |
| `/compare/positive-reinforcement-dog-academies` | Membership Dog Training Academies Compared: Dogmantics, 3 Lost Dogs, Fenzi & Pupford |

### 3.6 Breed profiles (`/dog-breeds/[slug]`)

| URL | Breed | Artwork |
|---|---|---|
| `/dog-breeds/golden-retriever` | Golden Retriever | SVG editorial card (placeholder) |
| `/dog-breeds/labrador-retriever` | Labrador Retriever | SVG editorial card (placeholder) |
| `/dog-breeds/german-shepherd` | German Shepherd | SVG editorial card (placeholder) |
| `/dog-breeds/french-bulldog` | French Bulldog | SVG editorial card (placeholder) |
| `/dog-breeds/beagle` | Beagle | SVG editorial card (placeholder) |
| `/dog-breeds/poodle` | Poodle | SVG editorial card (placeholder) |
| `/dog-breeds/shih-tzu` | Shih Tzu | SVG editorial card (placeholder) |
| `/dog-breeds/dachshund` | Dachshund | SVG editorial card (placeholder) |
| `/dog-breeds/border-collie` | Border Collie | SVG editorial card (placeholder) |
| `/dog-breeds/siberian-husky` | Siberian Husky | SVG editorial card (placeholder) |

### 3.7 Shop by Need (`/shop-by-need/[slug]`)

| URL | Need |
|---|---|
| `/shop-by-need/affordable-essentials` | Find Affordable Essentials |
| `/shop-by-need/comfortable-space` | Create a Comfortable Space |
| `/shop-by-need/gifts-for-dog-lovers` | Find Gifts for Dog Lovers |
| `/shop-by-need/improve-feeding-routines` | Improve Feeding Routines |
| `/shop-by-need/improve-leash-manners` | Improve Leash Manners |
| `/shop-by-need/keep-my-dog-entertained` | Keep My Dog Entertained |
| `/shop-by-need/keep-paws-clean` | Keep Paws Clean |
| `/shop-by-need/manage-shedding` | Manage Shedding |
| `/shop-by-need/monitor-my-dog` | Monitor My Dog |
| `/shop-by-need/prepare-for-a-new-puppy` | Prepare for a New Puppy |
| `/shop-by-need/train-my-new-puppy` | Train My New Puppy |
| `/shop-by-need/travel-with-my-dog` | Travel With My Dog |

### 3.8 Brand pages (`/brands/[slug]`)

| URL | Brand |
|---|---|
| `/brands/brain-training-for-dogs` | Brain Training for Dogs |
| `/brands/chuckit` | Chuckit! |
| `/brands/dogmantics` | Dogmantics |
| `/brands/dunbar` | Dunbar Academy |
| `/brands/fenzi` | Fenzi Dog Sports Academy |
| `/brands/fi` | Fi |
| `/brands/four-paws` | Four Paws |
| `/brands/hertzko` | Hertzko |
| `/brands/k-and-h` | K&H Pet Products |
| `/brands/k9-of-mine` | K9 of Mine |
| `/brands/k9-training-institute` | K9 Training Institute |
| `/brands/kong` | KONG |
| `/brands/kurgo` | Kurgo |
| `/brands/lickimat` | LickiMat |
| `/brands/nina-ottosson` | Nina Ottosson |
| `/brands/outward-hound` | Outward Hound |
| `/brands/petmate` | Petmate |
| `/brands/petsafe` | PetSafe |
| `/brands/pupford` | Pupford |
| `/brands/ruffwear` | Ruffwear |
| `/brands/spiritdog-training` | SpiritDog Training |
| `/brands/three-lost-dogs` | 3 Lost Dogs Academy |
| `/brands/trixie` | Trixie |
| `/brands/west-paw` | West Paw |
| `/brands/woofz` | Woofz |

### 3.9 Journal (`/journal/[slug]`)

No `journal_article` content items are published — index renders its empty state. No routes to inventory.

## 4. Required artwork summary

Full machine-readable manifest: `docs/GRAPHICS_MANIFEST.json` — **86 assets**.

| Group | Count | Priority | Notes |
|---|---|---|---|
| `public/graphics/products/` | 35 | 35×P1 | see manifest |
| `public/graphics/guides/` | 17 | 17×P0  | see manifest |
| `public/graphics/comparisons/` | 6 | 6×P1 | see manifest |
| `public/graphics/breeds/` | 10 |  | see manifest |
| `public/graphics/categories/` | 7 |  | see manifest |
| `public/graphics/banners/` | 2 |  | see manifest |
| `public/graphics/infographics/` | 9 |  | see manifest |

## 5. Content depth audit (spot-checked)

- **Product assessments**: all 35 published as `product_assessment` content at `/products/<slug>/assessment`. Section completeness varies per draft; rubric scores not populated (see §2).
- **Buying guides**: 9 published; several lack unique covers and GUIDE_CONTEXT linkage.
- **Educational guides**: 8 published (training/behavior cluster) — same cover gap.
- **Comparisons**: 6 published with weighted criteria; no cover art.
- **Breed profiles**: 10 static config profiles with FAQ + JSON-LD — content complete, imagery placeholder.
- **Journal**: empty — no articles published.

## 6. Functionality findings

| Area | Status |
|---|---|
| Internal links | 0 broken (scripts/check-internal-links.mjs, last run post-deploy) |
| Product cover HTTP | 35/35 → 200 |
| Guide covers | 5/17 render art; 12/17 none (GUIDE_CONTEXT gap) |
| Product scores | hidden — editorial_score NULL on all products; rubric exists but unpopulated |
| Journal | empty state (no articles) — acceptable but flagged |
| Product finder | live at /tools/dog-product-finder, deterministic, tested |
| Affiliate CTAs | inactive until owner adds URLs — correct per spec |
| Draft protection | public_* views enforce published-only; verified |
| Mobile | responsive grid/typography per design system; visual QA screenshots pending owner review |

## 7. Screenshots

Automated screenshot capture is not available in this environment. All routes above were verified via HTTP 200 + HTML inspection. Desktop/mobile screenshot pass to be completed in browser preview with owner.

## 8. Corrections queued (post-inventory)

1. Add GUIDE_CONTEXT entries for the 12 uncovered guides (category + related links) — code fix, no approval needed.
2. Populate editorial scores via rubric workflow — requires genuine assessment scoring, NOT auto-generated.
3. Replace generic SVG product covers with licensed/editorial artwork per manifest (P1).
4. Produce unique guide covers (P0 — 12 missing entirely).
5. Journal content — first articles pending editorial pipeline.

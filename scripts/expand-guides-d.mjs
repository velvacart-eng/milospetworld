// Long-form SEO expansion — batch D (5 guides). Latest draft version is
// rewritten in place; published items without a pending draft get a new one.
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(
  readFileSync(join(root, ".env.local"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")];
    }),
);
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

const ARTICLES = {
"best-cooling-products-for-dogs": `When temperatures rise, dogs overheat faster than humans — they can't sweat, and their primary cooling mechanism (panting) fails in high humidity. These products genuinely help, ranked by effectiveness and practicality.

## Understanding canine heat risk

Dogs regulate temperature through panting, blood vessel dilation in their ears and feet, and seeking cool surfaces. Brachycephalic breeds (Bulldogs, Pugs, Boxers), thick-coated breeds (Huskies, Malamutes), seniors and overweight dogs overheat fastest. A dog's normal temperature is 38–39°C; above 40°C is an emergency.

**Warning signs of overheating**: heavy panting, drooling, bright red gums, lethargy, stumbling, vomiting, collapse. If you see these, move to shade, apply cool (not ice-cold) water, and call a vet immediately.

## Cooling products that actually work

### Cooling beds and mats

The most effective passive cooling — your dog lies on a surface that draws heat away.

- **Pressure-activated gel mats**: cool on contact, no refrigeration needed; good for crates and cars
- **Elevated mesh beds**: air circulates underneath; best for outdoor use and hot climates
- **Self-cooling beds**: some use phase-change materials that stay cool for hours
- **Our picks**: [K&H Cooling Pet Bed](/products/k-and-h-cooling-pet-bed) for elevated outdoor use, [K&H Ortho Bolster](/products/k-and-h-orthopedic-bolster-bed) for indoor joint support with cooling properties

**Limitations**: cooling mats lose effectiveness after 1–2 hours; re-soak or refrigerate as needed. They don't replace shade and water.

### Cooling vests and bandanas

Evaporative cooling — soak in water, wring out, and the evaporation process cools the dog's body.

- **Best for**: walks, hikes, outdoor activities in warm (not extreme) weather
- **Look for**: lightweight, breathable fabric that holds water without becoming heavy; reflective trim for visibility
- **Limitations**: less effective in high humidity (evaporation slows); not a substitute for shade and rest

### Portable cooling accessories

- **Collapsible bowls**: for frequent water breaks — see [portable bowls](/guides/best-portable-dog-bowls-and-bottles)
- **Frozen water bottles**: cheap, effective, reusable — wrap in a towel to prevent frostbite
- **Cooling bandanas**: lighter than vests, good for short outings

### What doesn't work well

- **Ice baths**: rapid cooling can cause shock; use cool water, not ice
- **Frozen treats alone**: help internally but don't address external heat load
- **"Cooling" shampoo without other measures**: temporary effect, not a solution for hot days

## Practical cooling strategies

### Schedule management

- **Walk during cooler hours**: early morning (before 8am) and late evening (after 7pm) are safest
- **Shorter, more frequent walks**: 10-minute walks beat one long one in heat
- **Avoid midday heat**: pavement can reach 60°C+ and burn paws — test with your hand first

### Home cooling

- **Air conditioning or fans**: dogs need airflow just like humans
- **Cool surfaces**: tile, hardwood, or cooling mats — avoid hot outdoor surfaces
- **Fresh water**: multiple bowls in different rooms, refreshed regularly
- **Frozen enrichment**: stuff a [KONG](/products/kong-classic-dog-toy) or [Toppl](/products/west-paw-toppl) with wet food and freeze — mental stimulation plus cooling

### Travel and car safety

- **Never leave dogs in parked cars**: temperatures rise 10°C in 10 minutes even with windows cracked
- **Crate with ventilation**: if travel is necessary, ensure airflow and stop every 30 minutes
- **Cooling mats for cars**: pressure-activated mats work well on seats

## Matching products to your dog

- **Brachycephalic breeds** (Bulldogs, Pugs): highest risk — cooling vests, mats, and strict activity management are essential
- **Thick-coated breeds** (Huskies, Malamutes): elevated beds, cooling vests, and shade are critical; consider a summer clip with your groomer
- **Senior dogs**: reduced heat tolerance — cooling beds with orthopedic support, shorter walks
- **Active dogs**: cooling vests for hikes, portable bowls for water breaks

## When to seek veterinary help

Heatstroke is an emergency — symptoms include collapse, seizures, vomiting, bright red or pale gums, and disorientation. Move to shade, apply cool water (not ice), offer small amounts of water, and transport to a vet immediately. Don't wait for symptoms to "pass."

## Frequently asked questions

### How hot is too hot for dogs?

Above 27°C (80°F) is uncomfortable for most dogs; above 32°C (90°F) is dangerous, especially for at-risk breeds. Humidity makes it worse — panting is less effective when air is saturated.

### Do cooling vests really work?

Yes, when used correctly — soak thoroughly, wring out, and re-wet every 30–60 minutes. They're most effective in dry heat; less so in humidity.

### Can I shave my dog for summer?

Only for breeds where it's safe — double-coated breeds (Huskies, Golden Retrievers) should never be shaved; their coat insulates against heat. Single-coated breeds may benefit from a summer trim. Consult a groomer or vet.

### What's the best cooling product for cars?

Pressure-activated gel mats or cooling seat covers — they work without electricity and stay cool for hours. Pair with window shades and never leave dogs unattended.

## Bottom line

Cooling products help but don't replace common sense: walk in cooler hours, provide shade and fresh water, never leave dogs in cars, and know the signs of heatstroke. Match products to your dog's risk level — brachycephalic and thick-coated breeds need more protection than short-coated, lean breeds.

*Related: [Summer heat safety](/journal/keeping-dogs-cool-in-summer-heat) · [Travel gear](/guides/best-travel-gear-for-dogs) · [Product finder](/tools/dog-product-finder)*`,

"best-dog-enrichment-products": `A tired dog is a good dog — but physical exercise alone isn't enough. Mental enrichment prevents boredom, reduces destructive behaviour and strengthens your bond. These products genuinely engage your dog's brain, ranked by effectiveness.

## Why mental enrichment matters

Dogs are problem-solvers by nature — they need to work for food, explore scents and solve puzzles. Without mental stimulation, they invent their own entertainment (usually destructive). Enrichment products channel natural behaviours into acceptable outlets: foraging, hunting, chewing, problem-solving.

## Enrichment product categories

### Food-dispensing toys and puzzles

The gold standard — they combine eating (a natural reward) with problem-solving.

- **Slow feeders**: bowls with mazes or ridges that make dogs eat slower — see [slow feeder comparison](/compare/slow-feeder-bowls)
- **Puzzle feeders**: multi-step devices that require manipulation to release food
- **Stuffable toys**: [KONG Classic](/products/kong-classic-dog-toy), [Wobbler](/products/kong-wobbler), [Toppl](/products/west-paw-toppl) — freeze with wet food for longer engagement
- **Treat-dispensing balls**: roll them around to release treats — good for moderate chewers

**Best for**: all dogs, especially high-energy breeds and those who eat too fast.

### Snuffle mats and scent work

Taps into the most powerful sense — smell. Hide treats in fabric strips or a mat and let your dog forage.

- **DIY or commercial mats**: fleece strips tied to a rubber mat
- **Scent work kits**: introduce formal nosework training
- **Hidden treat games**: hide treats around the house or yard

**Best for**: scent-driven breeds (Beagles, Bloodhounds), dogs who need calm-down activities, rainy-day entertainment.

### Chew and destructible toys

Satisfies the natural urge to chew — redirect from furniture to appropriate items.

- **Durable chews**: [KONG Flyer](/products/kong-flyer), [West Paw Zogoflex Tux](/products/west-paw-zogoflex-tux), [Nina Ottosson Dog Brick](/products/nina-ottosson-dog-brick)
- **Edible chews**: bully sticks, yak cheese — supervise and limit quantity
- **Rotating toys**: keep 4–5 favourites and swap weekly to maintain novelty

**Best for**: puppies, heavy chewers, dogs who destroy when bored — see [heavy chewer guide](/guides/best-toys-for-heavy-chewers).

### Interactive and electronic toys

- **Automatic ball launchers**: [Chuckit Ultra Ball Launcher](/products/chuckit-ultra-ball-launcher) for fetch without you
- **Treat-dispensing robots**: programmable toys that release treats on a schedule
- **App-controlled toys**: for dogs home alone — treat dispensers, cameras with treat function

**Best for**: high-energy dogs, dogs home alone, apartment dwellers with limited space.

### Training and trick devices

- **Clickers**: precise marker for training — see [clicker training](/products/petsafe-clik-r-clicker)
- **Agility equipment**: jumps, tunnels, weave poles for backyard or indoor training
- ** flirt poles**: exercise and predatory drive outlet

**Best for**: dogs who enjoy training, competitive dogs, puppies learning coordination.

## Matching enrichment to your dog

- **High-energy working breeds** (Border Collies, Malamutes): need both physical AND mental work — puzzle feeders, scent work, agility
- **Scent hounds** (Beagles, Bassets): snuffle mats and scent games are essential
- **Toy-driven breeds** (Labradors, Terriers): fetch toys, tug games, treat-dispensing balls
- **Senior dogs**: gentler puzzles, snuffle mats, slow feeders — mental work without physical strain
- **Anxious dogs**: food puzzles and chew toys provide calming, repetitive activity

## Creating an enrichment routine

- **Daily rotation**: don't leave the same toy out — rotate to maintain novelty
- **Meal-time enrichment**: replace bowl feeding with puzzle feeders or snuffle mats for at least one meal
- **Alone-time preparation**: leave enrichment toys when you leave to prevent separation anxiety — see [separation anxiety guide](/guides/separation-anxiety-in-dogs)
- **Supervised vs unsupervised**: some toys are safe unsupervised (KONG), others need monitoring (rope, plush)

## Common mistakes

- **Buying too many toys at once**: dogs need 4–5 favourites, not 20 options — rotate to keep them special
- **Leaving enrichment toys unsupervised**: even durable toys can break — check regularly for damage
- **Using enrichment as a substitute for training**: toys tire the body but don't teach manners — combine with training sessions
- **Ignoring your dog's preferences**: some dogs hate puzzles; others love them — watch what engages your dog

## Our enrichment picks

We assess enrichment products on durability, engagement and safety — see our [enrichment comparison](/compare/enrichment-toys) and individual assessments like [KONG Classic](/products/kong-classic-dog-toy), [West Paw Toppl](/products/west-paw-toppl) and [Nina Ottosson Dog Brick](/products/nina-ottosson-dog-brick).

## Frequently asked questions

### How much enrichment does my dog need?

At least 30 minutes of mental stimulation daily, in addition to physical exercise. High-energy breeds may need more — puzzle feeders, scent work, training sessions.

### What's the best enrichment for puppies?

Soft chew toys, stuffed KONGs (puppy-safe fill), snuffle mats, and simple puzzles. Avoid hard toys that damage baby teeth — see [puppy supplies](/guides/essential-puppy-supplies-new-dog-owners).

### Can enrichment replace training?

No — enrichment tires the body and prevents boredom, but doesn't teach manners or fix behaviour issues. Use enrichment alongside training, not instead of it.

### How do I know if my dog is bored?

Destructive behaviour, excessive barking, pacing, attention-seeking, and "inventing" entertainment (stealing, digging) are signs of boredom. Increase enrichment and exercise.

## Bottom line

Enrichment is essential for mental health — puzzle feeders, scent work, durable chews and interactive toys channel natural behaviours into acceptable outlets. Match products to your dog's energy level, rotate toys regularly, and combine enrichment with training for a well-rounded routine.

*Related: [Mental stimulation](/guides/how-to-keep-your-dog-mentally-stimulated) · [Heavy chewer toys](/guides/best-toys-for-heavy-chewers) · [Product finder](/tools/dog-product-finder)*`,

"best-dog-first-aid-kit-essentials": `Every dog owner should have a first aid kit — not because emergencies are common, but because when they happen, preparation makes the difference. This guide covers what to include, how to use it, and when to seek veterinary help.

## Why every dog needs a first aid kit

Dogs explore the world with their mouths — they eat things they shouldn't, cut paws on sharp objects, and can be injured on walks or at home. A stocked kit lets you handle minor issues immediately and stabilise serious ones until you reach a vet. Most emergencies aren't life-or-death, but prompt care prevents complications.

## Essential supplies

### Wound care

- **Gauze pads and rolls**: for covering wounds and applying pressure
- **Adhesive bandages**: for minor cuts and scrapes (vet wrap works better than human bandages)
- **Antiseptic solution**: chlorhexidine or povidone-iodine for cleaning wounds — never use alcohol or hydrogen peroxide on open wounds
- **Saline solution**: for flushing eyes and wounds
- **Tweezers**: for splinters and ticks — fine-tipped for precision
- **Styptic powder or cornstarch**: for bleeding nails

### Tools and equipment

- **Digital thermometer**: rectal thermometer with lubricant — normal dog temp is 38–39°C
- **Scissors**: blunt-tipped for cutting fur and bandages safely
- **Leash and muzzle**: an injured dog may bite from pain — a makeshift muzzle (gauze or cloth) or a commercial one is essential
- **Flashlight**: for examining wounds and checking for ticks
- **Gloves**: disposable for hygiene and protecting yourself from bloodborne pathogens

### Medications (with vet guidance)

- **Antihistamine**: diphenhydramine (Benadryl) for allergic reactions — confirm dosage with your vet
- **Antibiotic ointment**: for minor wounds — avoid neomycin-containing products (common allergen)
- **Pain relief**: NEVER give human medications (ibuprofen, acetaminophen, aspirin) — they're toxic to dogs. Ask your vet for pet-safe options in advance.
- **Electrolyte solution**: for dehydration from vomiting or diarrhoea

### Comfort and transport

- **Blanket**: for warmth and creating a makeshift stretcher
- **Collapsible bowl**: for water during transport
- **Treats**: for calming and rewarding cooperation
- **Carrier or crate**: for safe transport to the vet

## Situation-specific additions

### For active dogs

- **Tick remover**: proper tool for safe tick extraction
- **Paw balm**: for cracked pads and burns
- **Muscle balm**: for strains and sprains (vet-approved only)

### For puppies and seniors

- **Puppy-specific supplies**: softer bandages, gentler tools
- **Senior considerations**: blood pressure issues may need different handling — discuss with vet

### For specific health conditions

- **Diabetic dogs**: glucose monitoring supplies, insulin storage
- **Epileptic dogs**: emergency seizure protocol, medication schedule
- **Heart conditions**: vet-prescribed emergency medications

## How to use your kit

### Basic wound care

1. **Muzzle your dog** if there's any chance of biting — pain causes even gentle dogs to snap
2. **Assess the wound**: clean, bleeding, or contaminated?
3. **Clean gently**: flush with saline or antiseptic, don't scrub
4. **Apply pressure**: gauze for 5–10 minutes to stop bleeding
5. **Cover**: bandage or leave open to air depending on location
6. **Monitor**: check for infection signs (redness, swelling, discharge, fever)

### When to go to the vet immediately

- **Heavy bleeding** that doesn't stop with pressure
- **Deep wounds** or wounds near eyes, joints, or genitals
- **Suspected fractures**: don't try to set them — stabilise and transport
- **Difficulty breathing**: choking, allergic reaction, or respiratory distress
- **Poisoning**: ingestion of toxic substances — call poison control or vet immediately
- **Seizures lasting more than 5 minutes** or multiple seizures
- **Heatstroke**: see [cooling products](/guides/best-cooling-products-for-dogs) for prevention
- **Eye injuries**: any eye injury is urgent

### When home care is appropriate

- Minor cuts and scrapes that stop bleeding quickly
- Splinters that are easily removed
- Mild skin irritations
- Tick removal (if you're confident)
- Minor sprains (with vet-approved pain relief)

## Building your kit

### Store-bought vs DIY

Pre-made pet first aid kits are convenient but often include unnecessary items and lack pet-specific supplies. Many owners prefer building their own — it's cheaper and you know exactly what's inside.

### What to skip

- **Human bandages**: they don't stick to fur — use vet wrap or cohesive bandages
- **Alcohol and hydrogen peroxide**: too harsh for wounds — use saline or antiseptic
- **Human pain medications**: toxic to dogs — never include them
- **Expired supplies**: check dates regularly — medications and antiseptics expire

## Maintaining your kit

- **Check monthly**: ensure supplies are complete and unexpired
- **Restock after use**: replace used items immediately
- **Store properly**: cool, dry place — some medications need refrigeration
- **Know your vet's number**: program it into your phone and keep it in the kit
- **Review annually**: your dog's needs change with age and health status

## Our first aid recommendations

We assess first aid products on completeness, pet-safety and practicality — for specific kit recommendations, [enrichment products](/guides/best-dog-enrichment-products) for mental stimulation that can reduce injury risk.

## Frequently asked questions

### What should I do if my dog eats something toxic?

Call your vet or poison control immediately — don't induce vomiting unless instructed. Keep the packaging for identification. Common toxins: chocolate, xylitol, grapes, onions, certain plants.

### How do I muzzle an injured dog?

Use a commercial muzzle or make one from gauze/cloth — loop around the muzzle and behind the ears. Never muzzle a dog that's vomiting or having trouble breathing.

### Can I use Neosporin on my dog?

Avoid it — neomycin is a common allergen in dogs and can cause contact dermatitis. Use vet-approved antibiotic ointments instead.

### How often should I check my dog's paws?

After every walk in hot weather or rough terrain — check for cuts, thorns, burns, or foreign objects. See [walking essentials](/guides/dog-walking-essentials) for seasonal paw care.

## Bottom line

A well-stocked first aid kit is essential for every dog owner — not because emergencies are common, but because prompt care prevents complications. Build your kit with pet-specific supplies, know when to seek veterinary help, and maintain it regularly. Preparation is the best medicine.

*Related: [Enrichment products](/guides/best-dog-enrichment-products) · [Walking essentials](/guides/dog-walking-essentials) · [Product finder](/tools/dog-product-finder)*`,

"best-harnesses-for-puppies": `Puppies are wiggly, excitable and still learning — the harness you choose for those first months matters more than you think. A bad fit can cause chafing, escape attempts, or teach pulling before good habits form. Here's how to pick the right puppy harness.

## Why puppies need special harnesses

Puppies have soft bones, developing muscles and sensitive skin — a heavy or ill-fitting harness can cause real problems. They're also escape artists who can slip out of anything not properly fitted. The right harness is lightweight, adjustable and designed for a growing body.

## What to look for in a puppy harness

### Weight and size

- **Under 5 kg**: extra-small or puppy-specific harnesses with soft padding
- **5–10 kg**: small size with adjustable chest and belly straps
- **10–20 kg**: medium size — but check if it's still growing
- **Over 20 kg**: your puppy is probably not a puppy anymore — graduate to adult sizing

### Construction

- **Lightweight materials**: soft nylon or mesh — heavy webbing overwhelms small dogs
- **Padded chest and belly**: prevents chafing on soft puppy skin
- **Easy-on design**: step-in or overhead — whichever your puppy tolerates better
- **Secure buckles**: plastic is fine for puppies (they're not strong enough to break it), but check quality

### Adjustability

Puppies grow fast — a harness that fits today won't fit next month.

- **Multiple adjustment points**: chest, belly, and neck (if applicable)
- **Growth range**: some harnesses are designed to adjust as your puppy grows
- **Easy to re-adjust**: you shouldn't need tools or struggle to resize

## Harness types for puppies

### Step-in harnesses

- **Best for**: puppies who hate overhead harnesses, quick on/off for potty breaks
- **Look for**: wide chest piece, adjustable belly strap, soft padding
- **Limitations**: can be harder to put on a wiggly puppy

### Overhead harnesses

- **Best for**: puppies who tolerate overhead movement, more secure fit
- **Look for**: adjustable neck and chest, padded straps, quick-release buckles
- **Limitations**: some puppies find them scary initially

### Vest-style harnesses

- **Best for**: very small puppies, fashion-conscious owners
- **Look for**: soft fabric, secure closures, reflective trim
- **Limitations**: less adjustment range, may not last through growth spurts

### What to avoid for puppies

- **Heavy padded harnesses**: designed for adult dogs — too bulky and heavy for puppies
- **Head halters**: not appropriate for puppies — they need to learn to accept gear gradually
- **Harnesses with dangling straps or tags**: chewing hazards and tangling risks
- **Anything with small parts**: buttons, charms, or decorations can be swallowed

## Fitting your puppy's harness

1. **Measure before buying**: chest girth (behind front legs) and neck circumference
2. **Adjust for growth**: leave room for 2–3 cm of growth — don't buy the tightest fit
3. **Two-finger rule**: you should fit two fingers under the straps — snug but not tight
4. **Movement test**: your puppy should be able to sit, lie down, and walk without restriction
5. **Check daily**: puppies grow fast — re-check fit weekly during growth spurts

## Introducing the harness

Puppies need to learn to accept gear — don't just put it on and expect them to love it.

- **Start indoors**: let your puppy sniff and investigate the harness before putting it on
- **Short sessions**: 5–10 minutes at first, gradually increasing
- **Positive association**: pair harness-wearing with treats, play, and walks
- **Never force**: if your puppy panics, take it off and try again later — forcing creates lasting fear

## Common mistakes

- **Buying adult-size "to grow into"**: an oversized harness is dangerous — your puppy can escape or get tangled
- **Ignoring weight limits**: puppy harnesses have weight ranges — exceeding them compromises safety
- **Skipping the adjustment**: a harness that's too loose will slip off; too tight causes chafing
- **Leaving it on all day**: remove the harness when not walking — it can cause skin irritation and is a chewing hazard

## Our puppy harness recommendations

We assess puppy harnesses on safety, adjustability and comfort — see individual assessments like [Ruffwear Front Range](/products/ruffwear-front-range-harness) (adjustable for growth) and [Rabbitgoo No-Pull](/products/rabbitgoo-no-pull-harness) (lightweight design).

## Frequently asked questions

### When should I start using a harness with my puppy?

As soon as you start walking them outside — usually around 8–10 weeks after vaccinations begin. Before that, focus on indoor socialisation and handling.

### How do I know if the harness fits correctly?

You should fit two fingers under the straps, the harness shouldn't rotate or bunch, and your puppy should move freely without restriction.

### Can I use a collar for my puppy instead?

For walking, a harness is safer — it distributes pressure and prevents neck injury. Collars are fine for ID tags but not for leash attachment until your puppy has reliable leash skills.

### How often should I replace my puppy's harness?

Every 3–6 months during rapid growth, or when you notice wear, fraying, or poor fit. Invest in adjustable designs that grow with your puppy.

## Bottom line

Choose a lightweight, adjustable harness designed for puppies — not adult gear shrunk down. Fit it properly (two fingers of room), introduce it positively, and re-check fit as your puppy grows. The right harness makes early walks safer and more enjoyable for both of you.

*Related: [Puppy supplies](/guides/essential-puppy-supplies-new-dog-owners) · [No-pull harness](/guides/how-to-choose-a-no-pull-dog-harness) · [Product finder](/tools/dog-product-finder)*`,

"grooming-tools-for-long-haired-dogs": `Long-haired dogs are beautiful but high-maintenance — their coats mat, tangle and trap dirt faster than short-haired breeds. The right tools make grooming sessions shorter, safer and less stressful for both you and your dog. Here's what you actually need.

## Why long-haired breeds need special tools

Breeds like Golden Retrievers, Shih Tzus, Poodles, Collies and Sheepdogs have coats that grow continuously and mat easily. Without regular brushing, mats form close to the skin, pulling and causing pain. The right tools prevent mats before they form and make removal easier when they do.

## Essential grooming tools

### Brushes and combs

- **Slicker brush**: fine wire bristles that remove loose undercoat and prevent mats — the workhorse for long coats
- **Pin brush**: longer, softer bristles for finishing and detangling — gentler than slicker
- **Metal comb**: for checking for mats and working through tangles — essential for thorough grooming
- **Undercoat rake**: for breeds with dense undercoats (Huskies, Malamutes) — removes dead undercoat without damaging topcoat

**Our picks**: [Hertzko Self-Cleaning Slicker Brush](/products/hertzko-self-cleaning-slicker-brush) for daily maintenance, [Furminator-style tools](/products/hertzko-self-cleaning-slicker-brush) for undercoat removal.

### De-matting tools

- **Mat splitter or mat rake**: cuts through mats safely without pulling hair
- **Dematting comb**: has rotating teeth that glide through tangles
- **Scissors**: for removing severe mats — blunt-tipped, used carefully close to skin

**Warning**: never pull mats — it hurts your dog and damages the coat. Work through them gently or cut them out carefully.

### Clippers and trimmers

- **Cordless clippers**: for body trims, sanitary areas, and face/feet — quieter than corded models
- **Blades**: #10 for body work, #40 for sensitive areas (face, feet, sanitary)
- **Guards**: for blending and leaving length

**Safety**: always use clippers with a guard, work slowly, and keep blades cool — hot blades burn skin.

### Shampoo and conditioner

- **Hypoallergenic or oatmeal shampoo**: for sensitive skin
- **Moisturizing conditioner**: long coats need extra moisture to prevent dryness and breakage
- **Detangling spray**: makes brushing easier and reduces breakage

### Other essentials

- **Nail clippers or grinder**: long-haired dogs often have less visible nails — see [nail care](/guides/dog-nail-care-essentials)
- **Ear cleaner**: long-haired breeds are prone to ear infections — check weekly
- **Grooming table or non-slip mat**: keeps your dog secure during grooming
- **High-velocity dryer**: for drying after baths — prevents matting and speeds up drying time

## Grooming frequency by coat type

### Daily brushing (15–30 minutes)

- **Breeds**: Poodles, Bichon Frise, Shih Tzus, Lhasa Apsos, Maltese
- **Focus**: face, ears, legs, sanitary areas, and anywhere friction occurs

### Every-other-day brushing (20–40 minutes)

- **Breeds**: Golden Retrievers, Labradors, Collies, Shetland Sheepdogs
- **Focus**: ears, tail, legs, chest, and undercoat during shedding seasons

### Weekly brushing (30–60 minutes)

- **Breeds**: Huskies, Malamutes, Samoyeds, Chow Chows (during non-shedding seasons)
- **Focus**: undercoat removal during shedding seasons, otherwise maintenance

## Step-by-step grooming routine

1. **Brush before bathing**: remove all loose hair and mats — wet hair mats faster
2. **Bathe with lukewarm water**: use dog-specific shampoo, avoid eyes and ears
3. **Condition thoroughly**: long coats need extra moisture — leave in for 5–10 minutes
4. **Dry completely**: use a high-velocity dryer or towel dry — never leave damp
5. **Brush again while drying**: prevents mats from forming as the coat dries
6. **Trim as needed**: face, feet, sanitary areas, and any areas prone to matting
7. **Final brush**: ensure no mats remain and the coat is smooth

## Common mistakes

- **Brushing a dirty coat**: dirt and debris make mats worse — always brush before bathing
- **Using human brushes**: they're too harsh for dog coats — use dog-specific tools
- **Skipping conditioner**: long coats need moisture — dry coats break and tangle
- **Bathing too often**: weekly or bi-weekly is enough — over-bathing strips natural oils
- **Ignoring the undercoat**: surface brushing isn't enough — get to the undercoat for dense-coated breeds

## When to seek professional help

- **Severe matting**: mats close to the skin that you can't remove safely
- **Show coats**: specialized trimming for conformation showing
- **Medical conditions**: skin issues, parasites, or injuries that complicate grooming
- **Time constraints**: professional grooming every 4–6 weeks maintains coat health between your sessions

## Our grooming recommendations

We assess grooming tools on effectiveness, safety and durability — see our [grooming tools comparison](/compare/grooming-tools) and individual assessments like [Hertzko Slicker Brush](/products/hertzko-self-cleaning-slicker-brush) for daily maintenance.

## Frequently asked questions

### How often should I groom my long-haired dog?

Daily brushing for high-maintenance breeds (Poodles, Shih Tzus), every-other-day for moderate coats (Golden Retrievers, Collies), weekly for lower-maintenance long coats. Professional grooming every 4–6 weeks for trims.

### Can I groom my dog at home?

Yes, with the right tools and patience — start with brushing and nail trims, graduate to baths and trims as you gain confidence. Professional grooming is recommended for complex cuts or severe matting.

### What's the best brush for long-haired dogs?

A combination of slicker brush (daily maintenance), pin brush (finishing), and metal comb (dematting) covers most needs. Undercoat rakes are essential for double-coated breeds.

### How do I prevent mats?

Daily brushing, regular baths with conditioner, and keeping the coat clean and dry. Focus on high-friction areas: ears, tail, legs, and under collar.

## Bottom line

Long-haired dogs need regular, proper grooming — daily brushing with the right tools, regular baths with conditioner, and professional trims every 4–6 weeks. Invest in quality brushes and clippers, learn proper technique, and never pull mats. A well-groomed coat is healthier, more comfortable and easier to maintain.

*Related: [Grooming essentials](/guides/essential-dog-grooming-tools-for-home-use) · [Nail care](/guides/dog-nail-care-essentials) · [Product finder](/tools/dog-product-finder)*`,
};

// ---------- apply ----------
for (const [slug, body] of Object.entries(ARTICLES)) {
  const { data: item } = await sb.from("content_items").select("id,slug,workflow_status").eq("slug", slug).single();
  if (!item) { console.log(`MISSING ${slug}`); continue; }
  const { data: vers } = await sb.from("content_versions")
    .select("id,version_number,status,title,excerpt")
    .eq("content_item_id", item.id)
    .order("version_number", { ascending: false });
  const latest = vers?.[0];
  if (!latest) { console.log(`NOVERSION ${slug}`); continue; }

  if (latest.status === "draft") {
    const { error } = await sb.from("content_versions")
      .update({ body_markdown: body })
      .eq("id", latest.id);
    if (error) { console.log(`ERR ${slug}: ${error.message}`); continue; }
    console.log(`UPDATED draft v${latest.version_number} ${slug} (${body.split(/\s+/).length} words)`);
    continue;
  }

  const nextVersion = latest.version_number + 1;
  const { data: ex } = await sb.from("content_versions").select("id")
    .eq("content_item_id", item.id).eq("version_number", nextVersion).maybeSingle();
  if (ex) { console.log(`SKIP ${slug}: v${nextVersion} exists`); continue; }
  const { error } = await sb.from("content_versions").insert({
    content_item_id: item.id,
    version_number: nextVersion,
    title: latest.title,
    excerpt: latest.excerpt,
    body_markdown: body,
    status: "draft",
  });
  if (error) { console.log(`ERR ${slug}: ${error.message}`); continue; }
  console.log(`CREATED v${nextVersion} ${slug} (${body.split(/\s+/).length} words)`);
}
console.log("done");

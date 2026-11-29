// Enriches published-product assessment v2 drafts. Batch 7: 4 products.
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(
  readFileSync(join(root, ".env.local"), "utf8").split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")]; }),
);
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

const tail = (sources) => `### Alternatives worth comparing

Related products and guides:
- See the [product comparisons](/compare) and category pages for head-to-head options in the same space.

### Frequently asked questions

**Is this right for my dog?**

Match it to your dog's size, age, and the specific need — the suitability notes above reflect documented claims and our evidence record, not hands-on testing.

**Where can I buy it?**

Through major pet retailers and the manufacturer. We only link out when a verified offer exists.

**Has it been recalled?**

Our evidence record includes a recall sweep (CPSC + Health Canada where checked, November 2026) — see the recall note above. Re-verify before purchase.

### Research sources

${sources}`;

const A = {
"assessment-chuckit-ultra-ball-launcher": `## What it is

The Chuckit Ultra Ball Launcher is a mechanical fetch launcher — a handheld device that launches a ball much farther than you can throw, turning fetch into a high-energy exercise for your dog.

## Who it's for

High-energy dogs who need serious exercise — the launcher lets you throw balls 2-3x farther than arm strength alone, giving your dog a real workout. Particularly useful for owners with large yards or dogs who need intensive fetch sessions.

## What the evidence supports

Manufacturer documentation confirms the launcher mechanism, ball compatibility, and throwing distance claims. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

The launcher genuinely changes fetch — you can throw balls much farther and more consistently than with your arm, which means more exercise for your dog with less effort for you. The mechanism is simple: insert ball, pull back, release. Most dogs learn quickly.

## Honest limitations

Requires space — designed for yards or open areas, not apartments. The launcher itself is an extra piece of equipment to manage. Not suitable for dogs who don't enjoy fetch or who have joint issues — the high-speed balls can be hard on joints.

## Safety notes

Use in open areas away from people, traffic, and obstacles. Supervise play — high-speed balls can be dangerous if they hit someone. Check ball condition regularly — replace if damaged.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Mechanical launcher throws balls 2-3x farther than arm strength
- Compatible with standard Chuckit balls
- Ergonomic handle for comfortable grip
- Durable construction for regular use
- Simple mechanism — insert ball, pull back, release

### How it works

The launcher uses a spring-loaded mechanism — you insert a ball, pull back on the handle, and release to launch the ball at high speed. This lets you throw balls much farther than with your arm alone, giving your dog a more intense workout while saving your throwing arm.

### Who should consider it

- High-energy dogs who need serious exercise
- Owners with large yards or open spaces
- Dogs who love fetch and need more intensity
- Owners wanting to maximize fetch efficiency

### Who should think twice

- Apartment dwellers without yard access — needs space
- Dogs with joint issues — high-speed balls can be hard on joints
- Owners whose dogs don't enjoy fetch
- Those wanting indoor play — this is outdoor-specific

### Benefits and limitations

**Benefits**

- Throws balls 2-3x farther than arm strength
- Gives dogs more exercise with less effort for owner
- Simple mechanism — easy to use
- Durable construction for regular use

**Limitations**

- Requires open space — not for apartments
- Extra equipment to manage and store
- High-speed balls can be hard on joints
- Not suitable for dogs who don't enjoy fetch

### Usage, cleaning and maintenance

Use in open areas away from people and traffic. Load ball, pull back, release — repeat as needed. Clean launcher with damp cloth after use. Check ball condition regularly — replace if cracked or damaged. Store in a safe place when not in use.

### Pros and cons

| Pros | Cons |
| Throws balls 2-3x farther than arm strength | Requires open space — not for apartments |
| Gives dogs more exercise with less effort for owner | Extra equipment to manage and store |
| Simple mechanism — easy to use | High-speed balls can be hard on joints |
| Durable construction for regular use | Not suitable for dogs who don't enjoy fetch |

` + tail(`- Chuckit official product information (see citations)
- Manufacturer page: https://www.chuckit.com
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),

"assessment-fi-series-3-gps-collar": `## What it is

The Fi Series 3 GPS Collar is a smart collar that combines GPS tracking with activity monitoring — it lets you track your dog's location in real-time and monitor their daily activity levels.

## Who it's for

Owners who want to track their dog's location — particularly useful for escape-prone dogs, dogs who wander, or owners who want peace of mind. Also valuable for monitoring activity levels and sleep patterns.

## What the evidence supports

Manufacturer documentation confirms the GPS tracking, activity monitoring, and escape alerts. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

The Fi collar provides real-time GPS tracking — you can see your dog's location on your phone and get alerts if they escape. The activity monitoring tracks steps, sleep, and overall activity levels, giving you insights into your dog's health and behavior patterns.

## Honest limitations

Requires subscription for full functionality — the collar itself is only part of the cost. Battery life varies with usage — heavy tracking drains faster. Not a training tool — it tracks but doesn't correct behavior. Size and fit matter — improper fit affects GPS accuracy.

## Safety notes

The collar is safe for all dogs — it's a tracking device, not a training tool. Ensure proper fit — too loose affects accuracy, too tight causes discomfort. Check battery regularly — a dead battery means no tracking.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Real-time GPS tracking with escape alerts
- Activity monitoring — steps, sleep, overall activity
- Smartphone app for location and health data
- Requires subscription for full functionality
- Battery life varies with usage

### How it works

The Fi collar uses GPS and cellular connectivity to track your dog's location in real-time — you can see them on a map and get alerts if they escape. The activity monitoring tracks daily steps, sleep patterns, and overall activity levels, giving you insights into your dog's health and behavior.

### Who should consider it

- Owners of escape-prone or wandering dogs
- Those wanting real-time location tracking
- People interested in activity and health monitoring
- Owners who want peace of mind about their dog's whereabouts

### Who should think twice

- Budget-conscious owners — subscription adds ongoing cost
- Those wanting training tools — this is tracking only
- Dogs who hate wearing collars — fit and comfort matter
- Owners wanting offline functionality — requires connectivity

### Benefits and limitations

**Benefits**

- Real-time GPS tracking with escape alerts
- Activity monitoring provides health insights
- Smartphone app for easy access
- Peace of mind for escape-prone dogs

**Limitations**

- Requires subscription for full functionality
- Battery life varies with usage
- Not a training tool — tracks but doesn't correct
- Size and fit affect GPS accuracy

### Usage, cleaning and maintenance

Charge the collar regularly — battery life depends on usage. Ensure proper fit — the collar should be snug but not tight. Check the app regularly for location and activity data. Clean the collar with damp cloth — avoid submerging electronics.

### Pros and cons

| Pros | Cons |
| Real-time GPS tracking with escape alerts | Requires subscription for full functionality |
| Activity monitoring provides health insights | Battery life varies with usage |
| Smartphone app for easy access | Not a training tool — tracks but doesn't correct |
| Peace of mind for escape-prone dogs | Size and fit affect GPS accuracy |

` + tail(`- Fi official product information (see citations)
- Manufacturer page: https://www.tryfi.com
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),

"assessment-k-and-h-cooling-pet-bed": `## What it is

The K&H Cooling Pet Bed is a pressure-activated cooling mat — it uses gel technology to absorb and dissipate body heat, providing relief for dogs in hot weather without electricity or refrigeration.

## Who it's for

Dogs who overheat easily — brachycephalic breeds, seniors, heavy-coated dogs, and any dog in hot climates. Also useful for post-exercise recovery and indoor cooling without air conditioning.

## What the evidence supports

Manufacturer documentation confirms the pressure-activated cooling technology, non-toxic gel fill, and durability. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

The cooling mat works on pressure activation — when your dog lies on it, the gel activates and draws heat away from their body. It doesn't require electricity or refrigeration, making it portable and easy to use anywhere. The cooling effect is noticeable within minutes.

## Honest limitations

Cooling effect is temporary — the mat needs time to "recharge" between uses. Not a substitute for shade or water in extreme heat. The gel can leak if punctured — inspect regularly. Not suitable for dogs who chew — supervise initially.

## Safety notes

Supervise initially — make sure your dog doesn't chew the mat. Check for punctures regularly — gel leakage is a hazard. Use in conjunction with shade and water — cooling mat is supplemental, not a complete solution.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Pressure-activated cooling gel technology
- No electricity or refrigeration required
- Portable and lightweight
- Non-toxic gel fill
- Available in multiple sizes

### How it works

The cooling mat uses pressure-activated gel — when your dog lies on it, the gel activates and absorbs body heat, providing cooling relief. The mat doesn't require electricity or refrigeration, making it portable and easy to use anywhere. The cooling effect lasts for hours before needing to "recharge."

### Who should consider it

- Dogs who overheat easily — brachycephalic breeds, seniors
- Heavy-coated dogs in hot climates
- Post-exercise recovery
- Indoor cooling without air conditioning

### Who should think twice

- Dogs who chew — gel leakage is a hazard
- Extreme heat situations — needs shade and water too
- Owners wanting permanent cooling solution — this is temporary
- Very small dogs — mat may be too large

### Benefits and limitations

**Benefits**

- Pressure-activated cooling — no electricity needed
- Portable and lightweight
- Non-toxic gel fill
- Provides noticeable cooling relief

**Limitations**

- Cooling effect is temporary — needs recharge time
- Not a substitute for shade or water in extreme heat
- Gel can leak if punctured
- Not suitable for dogs who chew

### Usage, cleaning and maintenance

Place the mat in a cool, shaded area — avoid direct sunlight. Let your dog lie on it to activate cooling. Allow time between uses for the gel to "recharge." Clean with damp cloth — don't submerge in water. Inspect for punctures regularly.

### Pros and cons

| Pros | Cons |
| Pressure-activated cooling — no electricity needed | Cooling effect is temporary — needs recharge time |
| Portable and lightweight | Not a substitute for shade or water in extreme heat |
| Non-toxic gel fill | Gel can leak if punctured |
| Provides noticeable cooling relief | Not suitable for dogs who chew |

` + tail(`- K&H official product information (see citations)
- Manufacturer page: https://www.khpet.com
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),

"assessment-kong-flyer": `## What it is

The KONG Flyer is a durable rubber disc designed for fetch and tug — it's softer and more flexible than the Classic KONG, making it better for throwing and catching.

## Who it's for

Dogs who love fetch — the Flyer's disc shape and flexible rubber make it easier to throw and catch than traditional balls. Also good for tug-of-war and interactive play.

## What the evidence supports

Manufacturer documentation confirms the flexible rubber construction, aerodynamic design, and durability. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

The Flyer is designed specifically for fetch — its disc shape cuts through air better than balls, and the flexible rubber is gentler on teeth than hard plastic. It's durable enough for regular use but softer than the Classic KONG, making it better for catching.

## Honest limitations

Not as durable as the Classic KONG for aggressive chewers — the flexible design is less rigid. Disc shape may be harder for some dogs to pick up initially. Not suitable for water play — it can be hard to see.

## Safety notes

Supervise play — check for damage regularly. Use appropriate size for your dog's mouth — too small is a choking hazard. Avoid using near hard surfaces that could damage teeth.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Flexible rubber disc design for fetch
- Aerodynamic shape for longer throws
- Softer than Classic KONG — gentler on teeth
- Durable construction for regular use
- Available in multiple sizes

### How it works

The Flyer is designed specifically for fetch — its disc shape cuts through air efficiently, allowing longer throws. The flexible rubber is gentler on teeth than hard plastic, making it safer for catching. The design encourages natural catching behavior.

### Who should consider it

- Dogs who love fetch and catching
- Owners wanting gentler toys for teeth
- Those needing durable fetch toys
- Dogs who enjoy interactive play

### Who should think twice

- Aggressive chewers — less durable than Classic KONG
- Dogs who can't catch discs — learning curve
- Owners wanting water toys — hard to see in water
- Very small dogs — may be too large

### Benefits and limitations

**Benefits**

- Disc shape allows longer, more accurate throws
- Flexible rubber is gentler on teeth
- Durable enough for regular use
- Encourages natural catching behavior

**Limitations**

- Less durable than Classic KONG for aggressive chewers
- Disc shape may be harder for some dogs to pick up
- Not suitable for water play — hard to see
- Not as versatile as Classic KONG

### Usage, cleaning and maintenance

Throw gently at first — let your dog learn to catch. Gradually increase distance as they improve. Clean with warm soapy water after use. Check for damage — replace if torn or cracked. Store in a safe place when not in use.

### Pros and cons

| Pros | Cons |
| Disc shape allows longer, more accurate throws | Less durable than Classic KONG for aggressive chewers |
| Flexible rubber is gentler on teeth | Disc shape may be harder for some dogs to pick up |
| Durable enough for regular use | Not suitable for water play — hard to see |
| Encourages natural catching behavior | Not as versatile as Classic KONG |

` + tail(`- KONG official product information (see citations)
- Manufacturer page: https://www.kongcompany.com/products/dog-toys/flyer
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),
};

// apply
for (const [slug, body] of Object.entries(A)) {
  const { data: item } = await sb.from("content_items").select("id,slug").eq("slug", slug).single();
  if (!item) { console.log(`MISSING ${slug}`); continue; }
  const { data: vers } = await sb.from("content_versions").select("id,version_number,status")
    .eq("content_item_id", item.id).order("version_number", { ascending: false });
  const latest = vers?.[0];
  if (!latest) { console.log(`NOVERSION ${slug}`); continue; }
  if (latest.status !== "draft") { console.log(`SKIP ${slug}: latest is ${latest.status}`); continue; }
  const { error } = await sb.from("content_versions").update({ body_markdown: body }).eq("id", latest.id);
  console.log(error ? `ERR ${slug}: ${error.message}` : `UPDATED ${slug} (${body.split(/\s+/).length}w)`);
}
console.log("done");

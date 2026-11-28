/**
 * Dog breed profiles (SPEC-07 §4/§5). Static editorial content — breed facts
 * are general characteristics consistent with AKC breed standards, not
 * guarantees about any individual dog. Product recommendations resolve
 * through verified catalogue attributes at render time; nothing here asserts
 * suitability for a specific dog.
 */

export interface BreedProfile {
  slug: string;
  name: string;
  group: string;
  size: "small" | "medium" | "large" | "giant";
  weightRange: string;
  heightRange: string;
  lifeExpectancy: string;
  energy: 1 | 2 | 3 | 4 | 5;
  shedding: 1 | 2 | 3 | 4 | 5;
  grooming: "low" | "moderate" | "high";
  trainability: "easier" | "moderate" | "independent";
  overview: string;
  characteristics: string[];
  exerciseNeeds: string;
  enrichmentNeeds: string;
  groomingNotes: string;
  trainingNotes: string;
  productCategories: string[]; // dogCategories slugs
  guideSlugs: string[]; // published content slugs
  faq: { q: string; a: string }[];
  references: { label: string; url: string }[];
}

const akc = (breed: string) => ({
  label: `American Kennel Club — ${breed}`,
  url: `https://www.akc.org/dog-breeds/${breed}/`,
});

export const breeds: BreedProfile[] = [
  {
    slug: "golden-retriever",
    name: "Golden Retriever",
    group: "Sporting",
    size: "large",
    weightRange: "55–75 lb",
    heightRange: "21.5–24 in",
    lifeExpectancy: "10–12 years",
    energy: 4,
    shedding: 4,
    grooming: "high",
    trainability: "easier",
    overview:
      "One of the most popular family breeds, the Golden Retriever is a friendly, eager-to-please sporting dog originally bred to retrieve game. Goldens are generally affectionate with people and other dogs, thrive on activity and mental work, and need regular grooming to manage their dense double coat.",
    characteristics: [
      "Friendly, outgoing temperament",
      "Dense water-repellent double coat in shades of gold",
      "Strong retrieving instinct — loves fetch and water",
      "Eager to please and highly food-motivated",
    ],
    exerciseNeeds:
      "Goldens need substantial daily exercise — brisk walks, swimming, fetch and off-leash play in safe areas. Without enough activity, they may invent their own entertainment, which often involves chewing or digging.",
    enrichmentNeeds:
      "Retrieving games, scent work, swimming and puzzle feeders suit this breed well. They are food-motivated, so treat-dispensing toys and training sessions double as enrichment.",
    groomingNotes:
      "Expect heavy seasonal shedding. Weekly brushing (more during coat blows) plus regular ear checks keeps the coat healthy. Many owners keep a slicker brush and undercoat rake on hand.",
    trainingNotes:
      "Goldens learn quickly with positive reinforcement and are among the easiest breeds to train. They excel at obedience, agility and scent games. Early socialisation helps keep their friendly default intact.",
    productCategories: ["toys-enrichment", "grooming", "walking-travel", "feeding", "beds-comfort"],
    guideSlugs: [
      "how-to-keep-your-dog-mentally-stimulated",
      "best-dog-puzzle-toys-for-mental-stimulation",
      "essential-dog-grooming-tools-for-home-use",
      "how-to-choose-the-right-dog-harness",
    ],
    faq: [
      {
        q: "Are Golden Retrievers good apartment dogs?",
        a: "They can adapt, but their exercise needs are substantial. A house with a yard and active owners suits them better; apartment living works only with dedicated daily exercise.",
      },
      {
        q: "How much does a Golden Retriever shed?",
        a: "Heavily — they have a dense double coat with seasonal blows. Daily brushing during shedding season and weekly the rest of the year is typical.",
      },
      {
        q: "What toys suit a Golden Retriever?",
        a: "Durable fetch toys, floating toys for swimming, puzzle feeders and sturdy chew toys. Avoid small toys they could swallow.",
      },
    ],
    references: [akc("golden-retriever")],
  },
  {
    slug: "labrador-retriever",
    name: "Labrador Retriever",
    group: "Sporting",
    size: "large",
    weightRange: "55–80 lb",
    heightRange: "21.5–24.5 in",
    lifeExpectancy: "10–12 years",
    energy: 5,
    shedding: 4,
    grooming: "moderate",
    trainability: "easier",
    overview:
      "The Labrador Retriever is a sturdy, short-coated sporting breed valued for its friendly nature, trainability and versatility as a family companion, hunting dog and assistance dog. Labs shed year-round and need consistent exercise and mental outlets.",
    characteristics: [
      "Friendly, outgoing, food-motivated",
      "Short dense double coat — sheds heavily",
      "Excellent swimmers with a strong retrieving drive",
      "Versatile working background",
    ],
    exerciseNeeds:
      "Labs are one of the highest-energy family breeds. They need vigorous daily exercise — running, swimming, fetch, fieldwork — plus training sessions to channel their drive.",
    enrichmentNeeds:
      "Retrieving, scent games, swimming and food puzzles all work well. Labs are famously food-driven, so treat puzzles and slow feeders are both enrichment and meal management.",
    groomingNotes:
      "The short coat is easy to brush but sheds heavily year-round. Weekly brushing controls loose hair; baths are only needed when dirty.",
    trainingNotes:
      "Highly trainable and eager to please. Labs respond excellently to positive reinforcement but can become mouthy or jumpy without consistent guidance — early training pays off.",
    productCategories: ["toys-enrichment", "feeding", "walking-travel", "grooming", "beds-comfort"],
    guideSlugs: [
      "how-to-keep-your-dog-mentally-stimulated",
      "best-dog-puzzle-toys-for-mental-stimulation",
      "how-to-choose-the-right-dog-harness",
      "how-much-exercise-does-my-dog-need",
    ],
    faq: [
      {
        q: "Do Labs need a lot of exercise?",
        a: "Yes — they are among the most energetic family breeds. Plan for vigorous daily activity plus mental stimulation.",
      },
      {
        q: "Are Labs good with children?",
        a: "Generally yes — their patient, friendly nature makes them popular family dogs, though their size and energy should be supervised with small children.",
      },
      {
        q: "How do I manage a Lab's appetite?",
        a: "Labs are prone to overeating. Slow feeders, measured portions and using part of their meal as training rewards help.",
      },
    ],
    references: [akc("labrador-retriever")],
  },
  {
    slug: "german-shepherd",
    name: "German Shepherd",
    group: "Herding",
    size: "large",
    weightRange: "50–90 lb",
    heightRange: "22–26 in",
    lifeExpectancy: "9–13 years",
    energy: 5,
    shedding: 4,
    grooming: "moderate",
    trainability: "easier",
    overview:
      "The German Shepherd is a confident, intelligent herding breed used worldwide in police, military and assistance work. They form deep bonds with their families and need a job to do — physical work, training or dog sports — to thrive.",
    characteristics: [
      "Highly intelligent and trainable",
      "Confident, alert, deeply bonded to family",
      "Double coat with heavy seasonal shedding",
      "Strong work drive",
    ],
    exerciseNeeds:
      "Shepherds need more than a walk — they require structured exercise, training and ideally a job. Agility, tracking, obedience or active hikes suit them well.",
    enrichmentNeeds:
      "Scent work, agility, obedience training and food puzzles channel this breed's drive. A bored Shepherd may resort to destructive or anxious behaviour.",
    groomingNotes:
      "The dense double coat sheds heavily twice a year. Regular brushing manages loose hair; plan for significant vacuuming during coat blows.",
    trainingNotes:
      "Among the most trainable breeds, but they need confident, consistent handling. Early socialisation and ongoing training are essential — an untrained Shepherd can become over-protective or reactive.",
    productCategories: ["training", "toys-enrichment", "walking-travel", "grooming"],
    guideSlugs: [
      "how-to-keep-your-dog-mentally-stimulated",
      "how-to-choose-the-right-dog-harness",
      "positive-reinforcement-vs-dominance-training-whats-the-science",
      "how-to-stop-leash-pulling-a-reward-based-approach",
    ],
    faq: [
      {
        q: "Are German Shepherds good family dogs?",
        a: "Yes, for active families who can provide training and socialisation. They are protective and bond deeply, but need an experienced, consistent owner.",
      },
      {
        q: "Do Shepherds need professional training?",
        a: "Not required, but strongly recommended — their intelligence and drive benefit from structured guidance, especially for first-time owners.",
      },
      {
        q: "How much exercise does a German Shepherd need?",
        a: "At least 1–2 hours of vigorous activity daily, plus mental challenges. A simple walk is usually not enough for this breed.",
      },
    ],
    references: [akc("german-shepherd-dog")],
  },
  {
    slug: "french-bulldog",
    name: "French Bulldog",
    group: "Non-Sporting",
    size: "small",
    weightRange: "16–28 lb",
    heightRange: "11–13 in",
    lifeExpectancy: "10–12 years",
    energy: 3,
    shedding: 2,
    grooming: "moderate",
    trainability: "moderate",
    overview:
      "The French Bulldog is a compact, affectionate companion breed with a distinctive bat-ear silhouette. They are generally low-energy, adapt well to apartment living and bond closely with their owners — but their shortened muzzle makes them sensitive to heat and overexertion.",
    characteristics: [
      "Compact, muscular, low-to-ground build",
      "Affectionate, playful, relatively low-energy",
      "Short coat — easy grooming, year-round light shedding",
      "Brachycephalic (flat-faced) — heat and exercise sensitive",
    ],
    exerciseNeeds:
      "Frenchies need moderate daily exercise — short walks and play sessions. Avoid strenuous exercise in heat; their breathing is less efficient than longer-nosed breeds.",
    enrichmentNeeds:
      "Puzzle toys, gentle fetch indoors and training games suit their energy level. They are food-motivated and enjoy learning tricks.",
    groomingNotes:
      "The short coat needs only weekly brushing. Pay attention to facial folds — they can trap moisture and need regular gentle cleaning.",
    trainingNotes:
      "Frenchies are intelligent but can be stubborn; keep sessions short, positive and consistent. Early socialisation helps their confident, social nature.",
    productCategories: ["toys-enrichment", "beds-comfort", "walking-travel", "feeding", "grooming"],
    guideSlugs: [
      "essential-puppy-supplies-new-dog-owners",
      "best-dog-puzzle-toys-for-mental-stimulation",
      "how-to-choose-a-comfortable-dog-bed",
      "how-to-keep-your-dog-mentally-stimulated",
    ],
    faq: [
      {
        q: "Are French Bulldogs good apartment dogs?",
        a: "Excellent choice for apartments — they are compact, relatively quiet and have moderate exercise needs.",
      },
      {
        q: "Can French Bulldogs handle hot weather?",
        a: "They are sensitive to heat due to their flat faces. Keep them cool, avoid midday exercise in summer, and never leave them in parked cars.",
      },
      {
        q: "Do Frenchies bark a lot?",
        a: "Generally less than many breeds, though they can be vocal when excited. Their compact size suits quieter households.",
      },
    ],
    references: [akc("french-bulldog")],
  },
  {
    slug: "beagle",
    name: "Beagle",
    group: "Hound",
    size: "small",
    weightRange: "20–30 lb",
    heightRange: "13–15 in",
    lifeExpectancy: "10–15 years",
    energy: 4,
    shedding: 3,
    grooming: "low",
    trainability: "moderate",
    overview:
      "The Beagle is a merry, compact hound breed known for its keen nose, friendly disposition and signature howl. Originally bred for rabbit hunting, Beagles are generally great with families but their scent drive means they need secure containment and patient recall training.",
    characteristics: [
      "Merry, curious, people-oriented",
      "Outstanding sense of smell — easily distracted by scents",
      "Short dense coat — easy care",
      "Moderate energy with bursts of enthusiasm",
    ],
    exerciseNeeds:
      "Beagles need daily walks plus safe off-leash sniffing time. Their nose leads — always use a secure harness and fenced area, as they can follow a scent for surprising distances.",
    enrichmentNeeds:
      "Scent games and nose work are ideal — hiding treats around the house or yard taps into their natural talent. Puzzle feeders and fetch also work well.",
    groomingNotes:
      "The short coat needs only weekly brushing. Beagles are moderate shedders; regular brushing keeps loose hair manageable.",
    trainingNotes:
      "Beagles are smart but independent — recall training requires patience and high-value rewards. They respond best to positive, game-like sessions rather than repetition.",
    productCategories: ["toys-enrichment", "walking-travel", "feeding", "grooming"],
    guideSlugs: [
      "how-to-keep-your-dog-mentally-stimulated",
      "best-dog-puzzle-toys-for-mental-stimulation",
      "how-to-choose-the-right-dog-harness",
      "how-to-stop-leash-pulling-a-reward-based-approach",
    ],
    faq: [
      {
        q: "Can Beagles be off-leash?",
        a: "Only in fully fenced, secure areas — their scent drive can override recall. A long line is a safer compromise for sniff walks.",
      },
      {
        q: "Are Beagles good with other dogs?",
        a: "Generally yes — they are pack-oriented and usually sociable, though their bay can be loud and they may chase small animals.",
      },
      {
        q: "Do Beagles bark a lot?",
        a: "They are known for baying and howling rather than constant barking — expect vocal moments, especially when bored or left alone.",
      },
    ],
    references: [akc("beagle")],
  },
  {
    slug: "poodle",
    name: "Poodle",
    group: "Non-Sporting",
    size: "medium",
    weightRange: "40–70 lb (standard)",
    heightRange: "15–24 in (standard)",
    lifeExpectancy: "12–15 years",
    energy: 4,
    shedding: 1,
    grooming: "high",
    trainability: "easier",
    overview:
      "The Poodle is an intelligent, athletic breed famous for its hypoallergenic-ish coat and top ranking in obedience trials. Poodles come in standard, miniature and toy sizes and excel at dog sports, making them versatile companions for active households.",
    characteristics: [
      "Highly intelligent — consistently top-ranked in obedience",
      "Dense curly coat — low shedding, high grooming needs",
      "Athletic build suited to dog sports",
      "Available in three sizes",
    ],
    exerciseNeeds:
      "Poodles need daily exercise — walks, fetch, swimming and dog sports. They are athletic and enjoy having a job, whether that's agility or learning tricks.",
    enrichmentNeeds:
      "Poodles excel at interactive toys, puzzle feeders and training games. Their intelligence means they need mental challenges as much as physical exercise.",
    groomingNotes:
      "The curly coat mats easily and needs regular professional grooming every 4–6 weeks plus weekly home brushing. Matting causes discomfort and skin issues if neglected.",
    trainingNotes:
      "One of the most trainable breeds — Poodles learn fast and thrive on positive reinforcement. They excel at obedience, agility and even advanced trick training.",
    productCategories: ["toys-enrichment", "grooming", "training", "walking-travel"],
    guideSlugs: [
      "essential-dog-grooming-tools-for-home-use",
      "how-to-keep-your-dog-mentally-stimulated",
      "how-to-choose-the-right-dog-harness",
      "positive-reinforcement-vs-dominance-training-whats-the-science",
    ],
    faq: [
      {
        q: "Are Poodles hypoallergenic?",
        a: "No dog is fully hypoallergenic, but Poodles shed very little, which means fewer allergens in the home for many people.",
      },
      {
        q: "How often do Poodles need grooming?",
        a: "Professional grooming every 4–6 weeks, plus weekly brushing at home to prevent mats.",
      },
      {
        q: "Are Poodles good with children?",
        a: "Generally yes — they are affectionate and patient, and their trainability makes them adaptable to family life.",
      },
    ],
    references: [akc("poodle-standard"), akc("poodle-miniature"), akc("poodle-toy")],
  },
  {
    slug: "shih-tzu",
    name: "Shih Tzu",
    group: "Toy",
    size: "small",
    weightRange: "9–16 lb",
    heightRange: "9–10.5 in",
    lifeExpectancy: "10–16 years",
    energy: 2,
    shedding: 3,
    grooming: "high",
    trainability: "moderate",
    overview:
      "The Shih Tzu is a small, sturdy companion breed with a flowing double coat and friendly, slightly stubborn personality. Bred as a palace lapdog, they thrive on companionship and moderate activity — ideal for quieter households and apartment living.",
    characteristics: [
      "Small, sturdy, compact build",
      "Long flowing coat — needs regular grooming",
      "Affectionate, friendly, slightly independent",
      "Relatively low energy",
    ],
    exerciseNeeds:
      "Shih Tzus need short daily walks and indoor play — they are not high-energy dogs. Their small size makes them well-suited to apartments and less active owners.",
    enrichmentNeeds:
      "Puzzle toys, gentle fetch and training games suit their energy level. They enjoy learning tricks and are food-motivated.",
    groomingNotes:
      "The long coat tangles easily — daily brushing is needed to prevent mats, or keep a shorter 'pet clip' for easier care. Eye cleaning is important due to their facial structure.",
    trainingNotes:
      "Shih Tzus are smart but can be stubborn — keep sessions short, positive and consistent. Early socialisation helps their friendly nature.",
    productCategories: ["toys-enrichment", "grooming", "beds-comfort", "walking-travel", "feeding"],
    guideSlugs: [
      "essential-dog-grooming-tools-for-home-use",
      "how-to-choose-the-right-dog-harness",
      "how-to-keep-your-dog-mentally-stimulated",
      "essential-puppy-supplies-new-dog-owners",
    ],
    faq: [
      {
        q: "Are Shih Tzus good apartment dogs?",
        a: "Excellent choice — they are small, relatively quiet and have low exercise needs.",
      },
      {
        q: "Do Shih Tzus shed a lot?",
        a: "They shed moderately — their long coat needs regular brushing to prevent tangles and loose hair around the home.",
      },
      {
        q: "Can Shih Tzus be left alone?",
        a: "They prefer company — they were bred as companion dogs and can struggle with long alone time. Consider their social needs before choosing this breed.",
      },
    ],
    references: [akc("shih-tzu")],
  },
  {
    slug: "dachshund",
    name: "Dachshund",
    group: "Hound",
    size: "small",
    weightRange: "16–32 lb",
    heightRange: "5–9 in",
    lifeExpectancy: "12–16 years",
    energy: 3,
    shedding: 3,
    grooming: "low",
    trainability: "moderate",
    overview:
      "The Dachshund is a long-bodied, short-legged hound breed originally bred to hunt badgers. They are brave, curious and bond closely with their owners, but their elongated spine means they need careful handling and weight management to protect their backs.",
    characteristics: [
      "Long body, short legs — distinctive silhouette",
      "Brave, curious, sometimes stubborn",
      "Three coat types: smooth, long-haired, wire-haired",
      "Prone to back issues — weight management critical",
    ],
    exerciseNeeds:
      "Dachshunds need moderate daily exercise — walks and play. Avoid activities that strain the spine: jumping on/off furniture, stairs and rough play should be managed.",
    enrichmentNeeds:
      "Puzzle toys, scent games and gentle fetch suit them well. Their hunting background means they enjoy tracking and nose work.",
    groomingNotes:
      "Grooming varies by coat type — smooth coats need minimal care, long-haired need daily brushing, wire-haired need regular stripping or clipping.",
    trainingNotes:
      "Dachshunds are smart but independent — they can be stubborn. Keep training positive, short and consistent. Early socialisation helps manage their protective instincts.",
    productCategories: ["toys-enrichment", "walking-travel", "beds-comfort", "grooming", "feeding"],
    guideSlugs: [
      "how-to-choose-a-comfortable-dog-bed",
      "how-to-choose-the-right-dog-harness",
      "best-dog-puzzle-toys-for-mental-stimulation",
      "how-to-keep-your-dog-mentally-stimulated",
    ],
    faq: [
      {
        q: "Are Dachshunds good with children?",
        a: "They can be, but their small size and potential back sensitivity mean supervision is important with young children.",
      },
      {
        q: "Do Dachshunds need ramps?",
        a: "Many owners use ramps for furniture and vehicles to protect the spine — it's a practical investment for this breed.",
      },
      {
        q: "Are Dachshunds barkers?",
        a: "They were bred to alert hunters — expect vocal tendencies. Training can manage but not eliminate this trait.",
      },
    ],
    references: [akc("dachshund")],
  },
  {
    slug: "border-collie",
    name: "Border Collie",
    group: "Herding",
    size: "medium",
    weightRange: "30–55 lb",
    heightRange: "18–22 in",
    lifeExpectancy: "12–15 years",
    energy: 5,
    shedding: 4,
    grooming: "moderate",
    trainability: "easier",
    overview:
      "The Border Collie is widely considered the most intelligent dog breed, originally bred to herd sheep. They are intense, driven workers who need a job — without sufficient mental and physical stimulation, they may develop anxiety or destructive behaviours.",
    characteristics: [
      "Exceptionally intelligent — top of breed IQ rankings",
      "Intense work drive and herding instinct",
      "Medium build, moderate double coat",
      "Needs constant mental and physical engagement",
    ],
    exerciseNeeds:
      "Border Collies need hours of vigorous activity daily — running, agility, flyball or herding. A simple walk is not enough; they need a job to do.",
    enrichmentNeeds:
      "This breed thrives on advanced training, agility, scent work and complex puzzle toys. Mental challenges are as important as physical exercise.",
    groomingNotes:
      "The double coat sheds moderately year-round with heavier seasonal blows. Weekly brushing manages loose hair.",
    trainingNotes:
      "Border Collies are among the most trainable breeds but need experienced handling. Their intelligence means they learn fast — but also get bored with repetition. Keep sessions varied and challenging.",
    productCategories: ["training", "toys-enrichment", "walking-travel", "grooming"],
    guideSlugs: [
      "how-to-keep-your-dog-mentally-stimulated",
      "positive-reinforcement-vs-dominance-training-whats-the-science",
      "how-much-exercise-does-my-dog-need",
      "how-to-stop-leash-pulling-a-reward-based-approach",
    ],
    faq: [
      {
        q: "Are Border Collies good family dogs?",
        a: "For active, experienced owners — yes. For sedentary households, they can become anxious and destructive without enough work.",
      },
      {
        q: "Do Border Collies need a job?",
        a: "Effectively yes — they need structured activity, training or dog sports daily. A bored Border Collie will find their own (often unwanted) job.",
      },
      {
        q: "Are Border Collies good with children?",
        a: "They can be, but their herding instinct may lead to nipping at running children. Early training and supervision are important.",
      },
    ],
    references: [akc("border-collie")],
  },
  {
    slug: "siberian-husky",
    name: "Siberian Husky",
    group: "Working",
    size: "large",
    weightRange: "35–60 lb",
    heightRange: "20–23.5 in",
    lifeExpectancy: "12–14 years",
    energy: 5,
    shedding: 5,
    grooming: "high",
    trainability: "independent",
    overview:
      "The Siberian Husky is a resilient, endurance athlete bred to pull sleds in Arctic conditions. They are friendly, social and famously independent — their strong prey drive and escape artistry mean secure containment is essential.",
    characteristics: [
      "Friendly, social, pack-oriented",
      "Thick double coat — very heavy seasonal shedding",
      "Independent streak — not a biddable breed",
      "High endurance and energy",
    ],
    exerciseNeeds:
      "Huskies need hours of vigorous daily exercise — running, hiking, pulling or sledding. They excel at endurance activities but are not suited to sedentary lifestyles.",
    enrichmentNeeds:
      "Pulling activities (skijoring, bikejoring), scent games and interactive toys suit their working heritage. Puzzle toys help but don't replace real exercise.",
    groomingNotes:
      "Huskies blow their undercoat dramatically twice a year — expect fur everywhere during shedding season. Regular brushing manages the rest of the year.",
    trainingNotes:
      "Huskies are intelligent but famously independent — they may ignore commands if something more interesting catches their attention. Consistent, positive training and secure containment are essential.",
    productCategories: ["walking-travel", "toys-enrichment", "grooming", "beds-comfort", "feeding"],
    guideSlugs: [
      "how-to-keep-your-dog-mentally-stimulated",
      "how-much-exercise-does-my-dog-need",
      "essential-dog-grooming-tools-for-home-use",
      "how-to-choose-the-right-dog-harness",
    ],
    faq: [
      {
        q: "Are Huskies good escape artists?",
        a: "Yes — they are famous for it. Secure fencing (6ft+), never leave off-leash in unfenced areas, and be prepared for Houdini-level escapism.",
      },
      {
        q: "Do Huskies shed a lot?",
        a: "Extremely — they blow their undercoat twice a year, shedding enormous amounts. Regular brushing helps but can't eliminate it.",
      },
      {
        q: "Are Huskies good with other dogs?",
        a: "Generally yes — they are pack-oriented and social. Same-sex pairs can sometimes be challenging, but they usually do well in multi-dog homes.",
      },
    ],
    references: [akc("siberian-husky")],
  },
];

export function getBreed(slug: string): BreedProfile | undefined {
  return breeds.find((b) => b.slug === slug);
}

export function breedSlugs(): string[] {
  return breeds.map((b) => b.slug);
}

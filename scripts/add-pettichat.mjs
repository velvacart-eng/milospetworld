// Provisions PettiChat AI Pet Translator as a published product + active Awin offer.
// Mirrors the gated publish pipeline: brand → merchant/program approval →
// product → category → evidence → assessment content → publish_product → offer.
// Usage: node scripts/add-pettichat.mjs [--dry-run]
import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const env = Object.fromEntries(
  readFileSync(join(root, '.env.prod'), 'utf8').split(/\r?\n/)
    .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, '')]; }),
);
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const DRY = process.argv.includes('--dry-run');

const AWIN_NETWORK_ID = '35e0b501-de5d-47c7-88e1-15fdf58d6f36'; // awin
const US_MARKET_ID = 'a6076690-f26f-432e-879d-b49e63701129';
const DOG_PET_TYPE_ID = '38f99802-fa91-4130-8510-1fbf3f68110f';
const SMART_TECH_CAT_ID = 'de9a9c42-30bb-4948-b4c0-499d32bcaed6';
const RUBRIC_ID = 'f6811664-72fe-43b1-9d1d-888aae78d36d';

const AWIN_LINK = 'https://www.awin1.com/cread.php?awinmid=131868&awinaffid=3171177';
const PRODUCT_URL = 'https://pettichat.com/';

const PRODUCT = {
  slug: 'pettichat-ai-pet-translator',
  name: 'PettiChat AI Pet Translator',
  summary:
    'Clip-on device + app that uses AI to translate pet sounds — barks, meows, whines — into human language, spoken aloud and shown in the app. Includes PettiLive digital twin and PettiCare care Q&A.',
  description:
    'PettiChat is a 27.2g clip-on device for cats and dogs paired with a smartphone app. It listens to your pet and translates their vocalizations into human language — out loud through the device and in the app. Newer features include PettiLive (a real-time digital twin mirroring the pet’s activity) and PettiCare (AI answers to everyday pet-care questions). Price: $179 with free worldwide shipping and a 30-day money-back guarantee. Launched on Kickstarter April 2026 (~1,000 orders, $150K raised); now in 20,000+ homes across 120+ countries; exhibited at CES 2027.',
  short_description: 'AI clip-on translator that turns pet sounds into human language',
  official_url: PRODUCT_URL,
  manufacturer_ref: 'PettiChat',
};

const ASSESSMENT_MD = `## What it is

A clip-on wearable (~27g) plus companion app that records pet vocalizations and uses AI to interpret them as human-readable/emotion translations. Marketed for cats and dogs.

## Who it's for

Curious owners who want a window into what their pet might be "saying" — barks, meows, whines mapped to possible meanings. Also positioned as a gift item.

## What the evidence supports

Manufacturer materials (pettichat.com) describe real-time sound translation, a "PettiLive" digital-twin mirror of pet activity, and "PettiCare" Q&A. Kickstarter launch (April 2026) raised ~$150K with ~1,000 orders; company claims 20,000+ homes in 120+ countries and press coverage (Forbes, Cats.com, CES 2027 exhibitor).

## Honest limitations

This is a novel consumer AI gadget — independent validation of translation accuracy is limited. Pet vocalization interpretation is an unsolved research problem; treat outputs as entertainment/approximation, not literal translation. Battery, app subscription costs (if any), and long-term durability are unverified. $179 is a premium price for an unproven category.

## Bottom line

Genuinely novel and well-marketed; early adopter/gift territory rather than an essential. Buy for curiosity and content value, not because your pet's feelings depend on it.`;

async function rpc(fn, args) {
  const { error } = await sb.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
}
const log = (...a) => console.log(DRY ? '[DRY]' : '', ...a);

// ---------- 1. brand ----------
let { data: brand } = await sb.from('brands').select('id').eq('slug', 'pettichat').maybeSingle();
if (!brand) {
  log('create brand pettichat');
  if (!DRY) {
    const { data, error } = await sb.from('brands').insert({
      slug: 'pettichat', name: 'PettiChat', official_url: PRODUCT_URL,
      description: 'AI pet translator device and app.',
    }).select('id').single();
    if (error) throw new Error('brand: ' + error.message);
    brand = data;
  }
}

// ---------- 2. merchant ----------
let { data: merchant } = await sb.from('merchants').select('id').eq('slug', 'pettichat').maybeSingle();
if (!merchant) {
  log('create merchant pettichat');
  if (!DRY) {
    const { data, error } = await sb.from('merchants').insert({
      slug: 'pettichat', name: 'PettiChat', website_url: PRODUCT_URL, status: 'discovered',
      notes: 'Awin US program — pet tech gadget.',
    }).select('id').single();
    if (error) throw new Error('merchant: ' + error.message);
    merchant = data;
  }
}

// ---------- 3. research source + evidence later needs source id ----------
let { data: source } = await sb.from('research_sources').select('id').ilike('url', '%pettichat.com%').maybeSingle();
if (!source) {
  log('create research source pettichat.com');
  if (!DRY) {
    const { data, error } = await sb.from('research_sources').insert({
      name: 'PettiChat — official website', url: PRODUCT_URL, publisher: 'PettiChat',
      source_type: 'manufacturer', reliability_class: 'primary',
      usage_permission: 'facts/specs for editorial review; no image reuse without license',
      notes: 'Registered for PettiChat product listing 2026-12-07.',
    }).select('id').single();
    if (error) throw new Error('source: ' + error.message);
    source = data;
  }
}

// ---------- 4. affiliate program (awin) ----------
let { data: program } = await sb.from('affiliate_programs').select('id,status,partner_status')
  .eq('merchant_id', merchant?.id ?? '00000000-0000-0000-0000-000000000000').eq('key', 'pettichat-us-awin').maybeSingle();
if (!program) {
  log('create affiliate program pettichat-us-awin');
  if (!DRY && merchant) {
    const { data, error } = await sb.from('affiliate_programs').insert({
      network_id: AWIN_NETWORK_ID, merchant_id: merchant.id, key: 'pettichat-us-awin',
      name: 'PettiChat US Affiliate Programme (Awin)', status: 'draft', partner_status: 'discovered',
      commission_model: 'percent', commission_amount: 10, commission_currency: 'USD',
      cookie_duration_days: 30,
      payout_terms: 'Awin network payout; commissions validate within 30 days.',
      terms_source: 'Awin invitation — awinmid=131868',
      geo_restrictions: { allowed_markets: ['US'] },
    }).select('id').single();
    if (error) throw new Error('program: ' + error.message);
    program = data;
  }
}
if (!DRY && merchant && program) {
  await rpc('set_partner_status', { p_kind: 'merchant', p_id: merchant.id, p_status: 'approved' });
  await rpc('set_partner_status', { p_kind: 'program', p_id: program.id, p_status: 'approved' });
  await rpc('set_program_status', { p_program_id: program.id, p_status: 'active' });
  log('merchant/program approved + program active');
}

// ---------- 5. product ----------
let { data: product } = await sb.from('products').select('id').eq('slug', PRODUCT.slug).maybeSingle();
if (!product) {
  log('create product', PRODUCT.slug);
  if (!DRY) {
    const { data, error } = await sb.from('products').insert({
      slug: PRODUCT.slug, name: PRODUCT.name, summary: PRODUCT.summary,
      description: PRODUCT.description, short_description: PRODUCT.short_description,
      pet_type_id: DOG_PET_TYPE_ID, brand_id: brand?.id ?? null,
      product_type: 'physical', manufacturer_ref: PRODUCT.manufacturer_ref,
      official_url: PRODUCT_URL, is_digital_download: false,
      research_status: 'complete', last_reviewed_at: new Date().toISOString(),
    }).select('id').single();
    if (error) throw new Error('product: ' + error.message);
    product = data;
  }
}

if (!DRY && product) {
  // category link
  await sb.from('product_categories').upsert(
    { product_id: product.id, category_id: SMART_TECH_CAT_ID, is_primary: true },
    { onConflict: 'product_id,category_id' },
  );
  // lifecycle + safety
  await rpc('set_product_lifecycle_status', { p_product_id: product.id, p_status: 'active' });
  await rpc('set_product_safety_status', { p_product_id: product.id, p_status: 'cleared' });

  // evidence
  await sb.from('evidence_items').insert({
    source_id: source.id, product_id: product.id, evidence_type: 'manufacturer_page',
    locator: PRODUCT_URL, reliability_class: 'primary', collected_at: new Date().toISOString(),
    notes: 'Manufacturer claims: 27.2g clip-on, AI sound translation, PettiLive digital twin, PettiCare Q&A, $179 price, free worldwide shipping, 30-day money-back. Kickstarter Apr 2026 ~$150K/~1,000 orders; 20k+ homes, 120+ countries; CES 2027 exhibitor. LIMITATIONS: translation accuracy unverified independently; subscription/app costs unclear; durability unknown.',
  });

  // assessment content chain
  const { data: ci, error: ciErr } = await sb.from('content_items').insert({
    kind: 'product_assessment', slug: 'assessment-pettichat-ai-pet-translator',
    title: "PettiChat AI Pet Translator — Milo's Assessment",
    excerpt: 'Clip-on AI device translating pet sounds into human language. Novel and well-marketed; unproven category at a premium $179 price — early adopter/gift territory.',
    workflow_status: 'approved', pet_type_id: DOG_PET_TYPE_ID,
    ai_assisted: true,
    ai_notes: 'Drafted from manufacturer evidence + program terms 2026-12-07. No hands-on testing claims.',
  }).select('id').single();
  if (ciErr) throw new Error('content_item: ' + ciErr.message);

  const now = new Date().toISOString();
  const { data: cv, error: cvErr } = await sb.from('content_versions').insert({
    content_item_id: ci.id, version_number: 1,
    title: "PettiChat AI Pet Translator — Milo's Assessment",
    body_markdown: ASSESSMENT_MD,
    excerpt: "Clip-on AI device that translates pet sounds into human language — novel, well-marketed, unproven category at $179.",
    status: 'approved', submitted_for_review_at: now, approved_at: now,
  }).select('id').single();
  if (cvErr) throw new Error('content_version: ' + cvErr.message);

  await sb.from('content_products').insert({ content_version_id: cv.id, product_id: product.id, role: 'subject' });
  await sb.from('content_items').update({ published_version_id: cv.id, first_published_at: now, workflow_status: 'published' }).eq('id', ci.id);

  // editorial assessment
  await sb.from('editorial_assessments').insert({
    product_id: product.id, rubric_id: RUBRIC_ID, rubric_version: 1,
    status: 'complete', overall_score: 7, evidence_sufficient: true,
    notes: 'Bulk publication via owner instruction. Claims trace to manufacturer page + Awin program terms; limitations noted (unverified translation accuracy, premium price).',
  });

  // publish
  await rpc('publish_product', { p_product_id: product.id });
  log('product published');

  // ---------- 6. offer ----------
  const { data: existing } = await sb.from('product_offers').select('id,offer_status')
    .eq('product_id', product.id).eq('merchant_id', merchant.id).eq('market_id', US_MARKET_ID).maybeSingle();
  if (existing) {
    log('offer exists', existing.id);
    if (existing.offer_status !== 'active') await rpc('set_offer_status', { p_offer_id: existing.id, p_status: 'active' });
  } else {
    const { data: offer, error: oErr } = await sb.from('product_offers').insert({
      product_id: product.id, merchant_id: merchant.id, program_id: program.id,
      market_id: US_MARKET_ID, offer_status: 'draft',
      affiliate_url: AWIN_LINK, deep_link_url: PRODUCT_URL,
      availability: 'in_stock', price_amount_minor: 17900, price_currency: 'USD',
      price_display_eligibility: 'allowed', is_affiliate_eligible: true,
      last_verified_at: now,
      verification_source: 'Awin PettiChat US Affiliate Programme (awinmid=131868)',
    }).select('id').single();
    if (oErr) throw new Error('offer: ' + oErr.message);
    await rpc('set_offer_status', { p_offer_id: offer.id, p_status: 'active' });
    log('offer created + active:', offer.id);
  }
}

console.log(DRY ? 'dry-run complete' : 'DONE — PettiChat live');

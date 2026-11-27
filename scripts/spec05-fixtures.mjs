// SPEC-05 §fixtures: isolated screenshot fixtures for the assessment page.
//   node scripts/spec05-fixtures.mjs insert     seed tagged shot05-* records
//   node scripts/spec05-fixtures.mjs cleanup    remove every shot05-* record
// Fixtures live only in the remote DB long enough to capture screenshots and
// MUST be removed afterwards. Clearly tagged; never real catalogue data.
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const env = {};
for (const line of readFileSync(join(root, ".env.local"), "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
  if (m) env[m[1]] = m[2].trim();
}
const mode = process.argv[2] ?? "insert";

const m = (env.DATABASE_URL ?? "").match(/^postgres(?:ql)?:\/\/(.*)$/);
if (!m) {
  console.error("DATABASE_URL missing/invalid in .env.local");
  process.exit(1);
}
const rest = m[1];
const atIdx = rest.lastIndexOf("@");
const credentials = rest.slice(0, atIdx);
const hostPart = rest.slice(atIdx + 1);
const colonIdx = credentials.indexOf(":");
const user = decodeURIComponent(credentials.slice(0, colonIdx));
const password = decodeURIComponent(credentials.slice(colonIdx + 1));
const [hostPort, ...dbParts] = hostPart.split("/");
const [host, port] = hostPort.split(":");
const database = dbParts.join("/").split("?")[0] || "postgres";

const client = new pg.Client({
  host, port: Number(port) || 5432, user, password, database,
  ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 15000,
});
await client.connect();

if (mode === "cleanup") {
  const steps = [
    `delete from public.content_citations where content_version_id in (select id from public.content_versions where content_item_id in (select id from public.content_items where slug like 'shot05-%'))`,
    `delete from public.content_reviews where content_version_id in (select id from public.content_versions where content_item_id in (select id from public.content_items where slug like 'shot05-%'))`,
    `delete from public.publication_records where content_item_id in (select id from public.content_items where slug like 'shot05-%')`,
    `delete from public.content_products where content_version_id in (select id from public.content_versions where content_item_id in (select id from public.content_items where slug like 'shot05-%'))`,
    `delete from public.product_assessment_profiles where content_version_id in (select id from public.content_versions where content_item_id in (select id from public.content_items where slug like 'shot05-%'))`,
    `delete from public.content_versions where content_item_id in (select id from public.content_items where slug like 'shot05-%')`,
    `delete from public.content_items where slug like 'shot05-%'`,
    `delete from public.editorial_assessment_scores where assessment_id in (select id from public.editorial_assessments where product_id in (select id from public.products where slug like 'shot05-%'))`,
    `delete from public.editorial_assessments where product_id in (select id from public.products where slug like 'shot05-%')`,
    `delete from public.product_offers where product_id in (select id from public.products where slug like 'shot05-%')`,
    `delete from public.product_categories where product_id in (select id from public.products where slug like 'shot05-%')`,
    `delete from public.product_customer_needs where product_id in (select id from public.products where slug like 'shot05-%')`,
    `delete from public.products where slug like 'shot05-%'`,
    `delete from public.research_sources where name like 'shot05-%'`,
    `delete from public.brands where slug like 'shot05-%'`,
    `delete from public.merchants where slug like 'shot05-%'`,
    `delete from public.affiliate_networks where key like 'shot05-%'`,
    `delete from public.affiliate_programs where key like 'shot05-%'`,
    `delete from public.profiles where id in (select id from auth.users where email like 'shot05-%@fixture.local')`,
    `delete from auth.users where email like 'shot05-%@fixture.local'`,
  ];
  for (const s of steps) {
    try {
      const r = await client.query(s);
      console.log(`${r.rowCount ?? 0}  ${s.slice(0, 90)}`);
    } catch (e) {
      console.log(`ERR ${e.message.slice(0, 80)}  ${s.slice(0, 60)}`);
    }
  }
  await client.end();
  process.exit(0);
}

// ---------- insert ----------
await client.query("begin");
try {
  const pet = (await client.query("select id from public.pet_types where key='dog'")).rows[0].id;
  const cat = async (slug) => (await client.query("select id from public.categories where slug=$1", [slug])).rows[0].id;
  const market = (await client.query("select id from public.markets where code='US'")).rows[0].id;
  const rubric = (await client.query("select id from public.scoring_rubrics where key='physical-product-editorial' and status='active'")).rows[0].id;

  const brand = (await client.query(
    `insert into public.brands (slug,name,description) values ('shot05-brand','Trailmark','Screenshot fixture brand') returning id`
  )).rows[0].id;
  const [m] = (await client.query(
    `insert into public.merchants (slug,name,status) values ('shot05-merchant','Shot05Merchant','approved') returning id`
  )).rows;
  const [net] = (await client.query(
    `insert into public.affiliate_networks (key,name,network_type,status) values ('shot05-net','Shot05Net','direct','approved') returning id`
  )).rows;
  const [prog] = (await client.query(
    `insert into public.affiliate_programs (merchant_id,network_id,key,name,status,partner_status)
     values ($1,$2,'shot05-prog','Shot05 Program','active','approved') returning id`, [m.id, net.id]
  )).rows;

  const [p] = (await client.query(
    `insert into public.products (slug,name,short_description,product_type,pet_type_id,brand_id,
       lifecycle_status,editorial_status,safety_review_status,last_reviewed_at)
     values ('shot05-trail-harness','Trailmark Alpine Harness',
       'Padded trail harness with reflective stitching for everyday hikes.',
       'physical',$1,$2,'active','published','cleared', now() - interval '3 days') returning id`,
    [pet, brand]
  )).rows;
  await client.query(
    `insert into public.product_categories (product_id,category_id,is_primary) values ($1,$2,true)`,
    [p.id, await cat("walking-travel")]
  );
  await client.query(
    `insert into public.product_offers (product_id,merchant_id,program_id,market_id,offer_status,
       price_amount_minor,price_currency,price_display_eligibility,availability,
       is_affiliate_eligible,last_verified_at)
     values ($1,$2,$3,$4,'active',4599,'USD','allowed','in_stock',false,now())`,
    [p.id, m.id, prog.id, market]
  );

  // Score breakdown fixture — complete, evidence-sufficient editorial assessment.
  const [ea] = (await client.query(
    `insert into public.editorial_assessments (product_id,rubric_id,rubric_version,status,overall_score,evidence_sufficient,assessed_at)
     values ($1,$2,1,'complete',8.4,true,now()) returning id`, [p.id, rubric]
  )).rows;
  const criteria = (await client.query(
    `select id, weight_pct from public.scoring_criteria where rubric_id=$1 order by sort_order`, [rubric]
  )).rows;
  const scores = [8.5, 9.0, 7.5, 8.0, 9.0];
  for (const [i, c] of criteria.entries()) {
    await client.query(
      `insert into public.editorial_assessment_scores (assessment_id,criterion_id,score)
       values ($1,$2,$3)`, [ea.id, c.id, scores[i % scores.length]]
    );
  }

  // Reviewer profile — reuse any existing profile, else create a fixture user.
  let reviewer = (await client.query("select id from public.profiles limit 1")).rows[0]?.id;
  if (!reviewer) {
    const uid = crypto.randomUUID();
    await client.query(
      `insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
         email_confirmed_at, created_at, updated_at)
       values ($1,'00000000-0000-0000-0000-000000000000','authenticated','authenticated',
         'shot05-reviewer@fixture.local','x', now(), now(), now())`, [uid]
    );
    reviewer = (await client.query(
      `insert into public.profiles (id, display_name) values ($1,'Shot05 Reviewer') returning id`, [uid]
    )).rows[0].id;
  }

  // Published assessment content chain (mirrors publish_content_item output).
  const [ci] = (await client.query(
    `insert into public.content_items (kind,slug,title,excerpt,workflow_status)
     values ('product_assessment','shot05-trail-harness-assessment',
       'Trailmark Alpine Harness — full assessment',
       'An evidence-based look at fit, durability and verified pricing.',
       'draft') returning id`
  )).rows;
  const [cv] = (await client.query(
    `insert into public.content_versions (content_item_id,version_number,title,body_markdown,excerpt,
       status,submitted_for_review_at,approved_by,approved_at)
     values ($1,1,'Trailmark Alpine Harness — full assessment',$2,$3,'draft', null, null, null) returning id`,
    [ci.id,
     `## Our verdict\n\nThe Trailmark Alpine Harness is a well-padded everyday harness that earns a **recommended with caveats** verdict: the fit system and hardware are strong, while the current evidence base on long-term durability remains moderate.\n\n## What we tested\n\n- **Fit adjustment** — five-point adjustment system fits a wide range of body shapes.\n- **Hardware** — welded steel D-ring and reinforced stitching at stress points.\n- **Visibility** — 360-degree reflective trim for low-light walks.\n\n## Pricing\n\nVerified offers start at $45.99 USD at partner merchants. Prices are checked by our team and may change.\n\n## Bottom line\n\nA dependable choice for most adult dogs; measure your dog carefully before purchase.`,
     'An evidence-based look at fit, durability and verified pricing.',
     ]
  )).rows;
  await client.query(
    `insert into public.content_products (content_version_id,product_id,role) values ($1,$2,'subject')`,
    [cv.id, p.id]
  );
  await client.query(
    `insert into public.content_reviews (content_version_id,reviewer_id,decision)
     values ($1,$2,'approved')`, [cv.id, reviewer]
  );
  await client.query(
    `insert into public.publication_records (content_item_id,content_version_id,published_by)
     values ($1,$2,$3)`, [ci.id, cv.id, reviewer]
  );
  await client.query(
    `update public.content_items set workflow_status='published', published_version_id=$2,
       first_published_at=now() - interval '1 day', last_substantive_update_at=now() - interval '1 day'
     where id=$1`, [ci.id, cv.id]
  );

  await client.query(
    `insert into public.product_assessment_profiles
       (content_version_id,verdict,assessment_summary,key_benefits,trade_offs,best_suited_for,
        important_considerations,safety_notes,evidence_confidence)
     values ($1,'recommended_with_caveats',$2,$3,$4,$5,$6,$7,'moderate')`,
    [cv.id,
     'A padded, adjustable harness with strong hardware and good low-light visibility. Recommended for most adult dogs with a few fit caveats.',
     JSON.stringify([
       { text: 'Five-point adjustment system accommodates a wide range of body shapes', basis: 'evidence' },
       { text: 'Welded steel D-ring and reinforced stitching at stress points', basis: 'evidence' },
       { text: '360-degree reflective trim improves visibility on evening walks', basis: 'interpretation' },
     ]),
     JSON.stringify([
       { text: 'Sizing runs slightly small — measure your dog before ordering', basis: 'evidence' },
       { text: 'No included treat pouch; accessories sold separately', basis: 'interpretation' },
     ]),
     JSON.stringify([
       { text: 'Adult dogs that pull moderately on leash', basis: 'interpretation' },
       { text: 'Owners walking in low-light conditions', basis: 'interpretation' },
     ]),
     JSON.stringify([
       { text: 'Check the fit twice in the first week — adjustment points settle with use', basis: 'interpretation' },
       { text: 'Not designed for extreme chewers; supervise first wears', basis: 'interpretation' },
     ]),
     'No unresolved safety flags. Hardware meets our stress-testing checklist; inspect stitching periodically.']
  );

  // Profile is frozen once the version is approved — promote it now.
  await client.query(
    `update public.content_versions set status='published',
       submitted_for_review_at=now() - interval '2 days',
       approved_by=$2, approved_at=now() - interval '1 day'
     where id=$1`, [cv.id, reviewer]
  );

  const [src] = (await client.query(
    `insert into public.research_sources (name,source_type,reliability_class,notes)
     values ('shot05-Independent Harness Review','editorial_publication','secondary','Screenshot fixture source') returning id`
  )).rows;
  await client.query(
    `insert into public.content_citations (content_version_id,source_id,citation_label)
     values ($1,$2,'1')`, [cv.id, src.id]
  );

  await client.query("commit");
  console.log("fixtures inserted: shot05-trail-harness + published assessment chain");
} catch (e) {
  await client.query("rollback");
  console.error("insert failed:", e.message);
  process.exit(1);
}
await client.end();

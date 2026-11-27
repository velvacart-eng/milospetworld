/* eslint-disable @typescript-eslint/no-explicit-any -- PGlite row results are dynamically typed */
import { describe, it, expect, beforeAll } from "vitest";
import { createTestDb, asUser, asAnon, asService } from "../../scripts/db-harness.mjs";

let db: any;

beforeAll(async () => {
  ({ db } = await createTestDb());
}, 120_000);

async function q(sql: string, params: any[] = []) {
  const r = await db.query(sql, params);
  return r.rows;
}
async function exec(sql: string) {
  await db.exec(sql);
}
async function asOwner() {
  await exec("reset role");
}
let seq = 0;
const uid = () => `00000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;

async function makeUser(role: string | null = null) {
  const id = uid();
  await asOwner();
  await q("insert into auth.users (id, email) values ($1, $2)", [id, `${id}@test.dev`]);
  if (role) {
    await q(
      `insert into public.user_roles (user_id, role_id)
       select $1, id from public.roles where key = $2`,
      [id, role]
    );
  }
  return id;
}

/** Enabled provider+model with configured per-image pricing (0022). */
async function seedImagePricing(costMinor: number | null, key = `prov-${uid().slice(-8)}`) {
  await asOwner();
  const [p] = await q(
    `insert into public.ai_providers (key,name,is_enabled) values ($1,'Test Provider',true) returning id`,
    [key]
  );
  const [m] = await q(
    `insert into public.ai_models (provider_id,model_key,is_enabled,image_cost_minor)
     values ($1,'test-model',true,$2::bigint) returning id`,
    [p.id, costMinor]
  );
  return { providerKey: key, modelKey: "test-model", providerId: p.id, modelId: m.id };
}

describe("migrations & reference data", () => {
  it("applies all migrations and seeds reference data", async () => {
    expect((await q("select count(*)::int c from public.categories where is_active"))[0].c).toBe(7);
    expect((await q("select count(*)::int c from public.customer_needs where is_active"))[0].c).toBe(12);
    expect((await q("select count(*)::int c from public.markets"))[0].c).toBe(4);
    expect((await q("select count(*)::int c from public.roles"))[0].c).toBe(8);
    expect((await q("select count(*)::int c from public.permissions"))[0].c).toBeGreaterThan(20);
    expect((await q("select count(*)::int c from public.feature_flags where enabled"))[0].c).toBe(0);
  });

  it("keeps stable public slugs", async () => {
    const slugs = (await q("select slug from public.categories order by sort_order")).map((r: any) => r.slug);
    expect(slugs).toEqual([
      "training", "toys-enrichment", "grooming", "feeding",
      "walking-travel", "smart-tech", "beds-comfort",
    ]);
  });

  it("physical rubric weights sum to 100; digital rubric stays draft", async () => {
    const rows = await q(
      `select r.key, r.status, coalesce(sum(c.weight_pct),0)::float total
       from public.scoring_rubrics r left join public.scoring_criteria c on c.rubric_id = r.id
       group by r.key, r.status order by r.key`
    );
    expect(rows.find((r: any) => r.key === "physical-product-editorial")).toMatchObject({ status: "active", total: 100 });
    expect(rows.find((r: any) => r.key === "digital-training-editorial")).toMatchObject({ status: "draft", total: 100 });
  });

  it("rejects rubric weights that do not sum to 100", async () => {
    await asOwner();
    await expect(
      exec(`insert into public.scoring_rubrics (key, name, status)
            values ('bad-rubric', 'Bad', 'draft');
            insert into public.scoring_criteria (rubric_id, key, name, weight_pct)
            select id, 'x', 'X', 50 from public.scoring_rubrics where key='bad-rubric';`)
    ).rejects.toThrow(/sum to 100/);
  });
});

describe("RLS — anonymous & ordinary users", () => {
  it("anon cannot read internal tables", async () => {
    await asAnon(db);
    for (const t of ["products", "product_offers", "evidence_items", "audit_events", "content_versions", "commercial_assessments"]) {
      // Either RLS filters every row (empty result) or the table-level
      // revoke rejects outright — both are acceptable denials.
      try {
        expect(await q(`select * from public.${t} limit 1`)).toEqual([]);
      } catch { /* permission denied */ }
    }
  });

  it("anon can read public-safe projections and active taxonomy", async () => {
    await asAnon(db);
    expect(await q("select * from public.public_products")).toEqual([]);
    expect(await q("select * from public.public_product_offers")).toEqual([]);
    expect(await q("select count(*)::int c from public.categories")).toEqual([{ c: 7 }]);
    expect(await q("select count(*)::int c from public.public_content")).toEqual([{ c: 0 }]);
  });

  it("authenticated non-admin sees no internal rows", async () => {
    const user = await makeUser();
    await asUser(db, user);
    for (const t of ["products", "product_offers", "evidence_items", "audit_events", "user_roles"]) {
      const rows = await q(`select * from public.${t}`);
      // user_roles: own row only is allowed; others must be invisible
      if (t === "user_roles") expect(rows.every((r: any) => r.user_id === user)).toBe(true);
      else expect(rows).toEqual([]);
    }
  });

  it("users cannot grant themselves roles", async () => {
    const user = await makeUser();
    await asUser(db, user);
    const roleId = (await asOwner(), (await q("select id from public.roles where key='admin'"))[0].id);
    await asUser(db, user);
    await expect(
      q("insert into public.user_roles (user_id, role_id) values ($1, $2)", [user, roleId])
    ).rejects.toThrow();
    await expect(exec(`select public.admin_grant_role('${user}', 'admin')`)).rejects.toThrow(/forbidden|permission/i);
  });

  it("admins cannot grant themselves roles via function", async () => {
    const admin = await makeUser("super_admin");
    await asUser(db, admin);
    await expect(exec(`select public.admin_grant_role('${admin}', 'admin')`)).rejects.toThrow(/yourself/i);
  });
});

describe("publication gates", () => {
  it("reports all blockers for a bare product", async () => {
    await asOwner();
    const cat = (await q("select id from public.categories where slug='training'"))[0].id;
    const pet = (await q("select id from public.pet_types where key='dog'"))[0].id;
    const [p] = await q(
      `insert into public.products (slug, name, product_type, pet_type_id, lifecycle_status)
       values ('gate-test', 'Gate Test', 'physical', $1, 'active') returning id`, [pet]
    );
    await q("insert into public.product_categories (product_id, category_id, is_primary) values ($1,$2,true)", [p.id, cat]);
    await asService(db);
    const blockers = (await q("select public.product_publication_blockers($1) b", [p.id]))[0].b;
    expect(blockers).toEqual(expect.arrayContaining([
      "missing_identity_fields", "no_evidence", "editorial_review_incomplete",
      "safety_review_not_cleared", "no_approved_assessment_version",
    ]));
  });

  it("publish_product rejects callers without permission", async () => {
    const editor = await makeUser("editor");
    await asOwner();
    const pet = (await q("select id from public.pet_types where key='dog'"))[0].id;
    const [p] = await q(
      `insert into public.products (slug, name, short_description, product_type, pet_type_id, lifecycle_status, editorial_status, safety_review_status)
       values ('pub-test', 'Pub', 'desc', 'physical', $1, 'active', 'approved', 'cleared') returning id`, [pet]
    );
    await asUser(db, editor);
    await expect(exec(`select public.publish_product('${p.id}')`)).rejects.toThrow(/forbidden/);
    // Even with permission it would fail on blockers — verify gate order:
    const admin = await makeUser("admin");
    await asUser(db, admin);
    await expect(exec(`select public.publish_product('${p.id}')`)).rejects.toThrow(/publication blocked/);
  });

  it("critical safety flag flips product out of cleared state", async () => {
    await asOwner();
    const pet = (await q("select id from public.pet_types where key='dog'"))[0].id;
    const [p] = await q(
      `insert into public.products (slug, name, product_type, pet_type_id, lifecycle_status, safety_review_status)
       values ('safety-test', 'Safety', 'physical', $1, 'active', 'cleared') returning id`, [pet]
    );
    await q(
      `insert into public.product_safety_flags (product_id, concern_type, severity, title)
       values ($1, 'choking_hazard', 'critical', 'Small parts')`, [p.id]
    );
    const st = (await q("select safety_review_status s from public.products where id=$1", [p.id]))[0].s;
    expect(st).toBe("flagged");
    const blk = (await asService(db), (await q("select public.product_publication_blockers($1) b", [p.id]))[0].b);
    expect(blk).toContain("critical_safety_flag_open");
  });
});

describe("editorial integrity", () => {
  it("submitted content versions are immutable", async () => {
    await asOwner();
    const [item] = await q(
      `insert into public.content_items (kind, slug, title) values ('buying_guide','immut','T') returning id`
    );
    const [v1] = await q(
      `insert into public.content_versions (content_item_id, version_number, title, body_markdown, submitted_for_review_at)
       values ($1, 1, 'T', 'body', now()) returning id`, [item.id]
    );
    await expect(
      q("update public.content_versions set body_markdown='changed' where id=$1", [v1.id])
    ).rejects.toThrow(/immutable/);
  });

  it("audit_events cannot be updated or deleted by API roles", async () => {
    const admin = await makeUser("admin");
    await asUser(db, admin);
    const rows = await q("select id from public.audit_events limit 1");
    if (rows.length) {
      await expect(q("update public.audit_events set operation='x' where id=$1", [rows[0].id])).rejects.toThrow();
      await expect(q("delete from public.audit_events where id=$1", [rows[0].id])).rejects.toThrow();
    }
  });
});

describe("data integrity", () => {
  it("enforces 2–4 products per comparison", async () => {
    await asOwner();
    const pet = (await q("select id from public.pet_types where key='dog'"))[0].id;
    const mk = async (s: string) => (await q(
      `insert into public.products (slug,name,product_type,pet_type_id) values ($1,$1,'physical',$2) returning id`, [s, pet]
    ))[0].id;
    // 4 products in one transaction: allowed.
    const ids = [await mk("cmp-a"), await mk("cmp-b"), await mk("cmp-c"), await mk("cmp-d")];
    const [c] = await q(`insert into public.comparisons (slug,title) values ('cmp-ok','C') returning id`);
    await exec(`begin;
      ${ids.map((p) => `insert into public.comparison_products (comparison_id, product_id) values ('${c.id}','${p}');`).join("\n")}
      commit;`);
    // 5 products: deferred count check must reject at commit.
    const p5 = await mk("cmp-e");
    await expect(exec(`begin;
      insert into public.comparison_products (comparison_id, product_id) values ('${c.id}','${p5}');
      commit;`)).rejects.toThrow(/between 2 and 4/);
  });

  it("rejects negative money amounts", async () => {
    await asOwner();
    await expect(
      q(`insert into public.product_offers (product_id, merchant_id, market_id, price_amount_minor, price_currency)
         values (gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), -100, 'USD')`)
    ).rejects.toThrow();
  });

  it("expired/inactive offers never appear in public_product_offers", async () => {
    await asOwner();
    const pet = (await q("select id from public.pet_types where key='dog'"))[0].id;
    const market = (await q("select id from public.markets where code='US'"))[0].id;
    const [m] = await q(`insert into public.merchants (slug,name,status) values ('m1','M','approved') returning id`);
    const [p] = await q(
      `insert into public.products (slug,name,short_description,product_type,pet_type_id,lifecycle_status,editorial_status,safety_review_status)
       values ('offer-prod','OP','d','physical',$1,'active','published','cleared') returning id`, [pet]
    );
    await q(
      `insert into public.product_offers (product_id, merchant_id, market_id, offer_status, price_amount_minor, price_currency,
         availability, is_affiliate_eligible, last_verified_at, expires_at)
       values ($1,$2,$3,'active',1999,'USD','in_stock',true, now(), now() - interval '1 day')`,
      [p.id, m.id, market]
    );
    await asAnon(db);
    expect(await q("select * from public.public_product_offers where product_id=$1", [p.id])).toEqual([]);
  });
});

describe("publication hardening (0017)", () => {
  // Fully-eligible fixture: published+active+cleared product, approved
  // merchant, US market, approved+active program, active verified offer.
  async function seedOfferFixture(tag: string) {
    await asOwner();
    const pet = (await q("select id from public.pet_types where key='dog'"))[0].id;
    const market = (await q("select id from public.markets where code='US'"))[0].id;
    const [m] = await q(
      `insert into public.merchants (slug,name,status) values ($1,$1,'approved') returning id`,
      [`m-${tag}`]
    );
    const [net] = await q(
      `insert into public.affiliate_networks (key,name,network_type,status)
       values ($1,$1,'direct','approved') returning id`,
      [`n-${tag}`]
    );
    const [prog] = await q(
      `insert into public.affiliate_programs (merchant_id,network_id,key,name,status,partner_status)
       values ($1,$2,$3,$3,'active','approved') returning id`,
      [m.id, net.id, `prog-${tag}`]
    );
    const [p] = await q(
      `insert into public.products (slug,name,short_description,product_type,pet_type_id,
         lifecycle_status,editorial_status,safety_review_status)
       values ($1,$1,'d','physical',$2,'active','published','cleared') returning id`,
      [`p-${tag}`, pet]
    );
    const [o] = await q(
      `insert into public.product_offers (product_id,merchant_id,program_id,market_id,
         offer_status,price_amount_minor,price_currency,price_display_eligibility,
         availability,affiliate_url,is_affiliate_eligible,last_verified_at)
       values ($1,$2,$3,$4,'active',2999,'USD','allowed','in_stock',
         'https://example.com/go',true,now()) returning id`,
      [p.id, m.id, prog.id, market]
    );
    return { p: p.id as string, m: m.id as string, prog: prog.id as string, o: o.id as string, market: market as string };
  }

  async function offerRows(oid: string) {
    await asAnon(db);
    return q("select * from public.public_product_offers where id=$1", [oid]);
  }

  it("a fully eligible offer is publicly visible with price and URL", async () => {
    const f = await seedOfferFixture("ok");
    const rows = await offerRows(f.o);
    expect(rows).toHaveLength(1);
    expect(Number(rows[0].price_amount_minor)).toBe(2999);
    expect(rows[0].affiliate_url).toBe("https://example.com/go");
  });

  it("offer disappears when merchant, program, market, product or offer state breaks", async () => {
    const f = await seedOfferFixture("mx");
    const hide = async (mutate: string, restore?: string) => {
      await asOwner();
      await exec(mutate);
      expect(await offerRows(f.o)).toHaveLength(0);
      if (restore) {
        await asOwner();
        await exec(restore);
        expect(await offerRows(f.o)).toHaveLength(1);
      }
    };
    await hide(`update public.merchants set status='suspended' where id='${f.m}'`,
      `update public.merchants set status='approved' where id='${f.m}'`);
    await hide(`update public.affiliate_programs set partner_status='suspended' where id='${f.prog}'`,
      `update public.affiliate_programs set partner_status='approved' where id='${f.prog}'`);
    await hide(`update public.affiliate_programs set status='paused' where id='${f.prog}'`,
      `update public.affiliate_programs set status='active' where id='${f.prog}'`);
    await hide(`update public.product_offers set expires_at=now()-interval '1 hour' where id='${f.o}'`,
      `update public.product_offers set expires_at=null where id='${f.o}'`);
    await hide(`update public.product_offers set last_verified_at=null where id='${f.o}'`,
      `update public.product_offers set last_verified_at=now() where id='${f.o}'`);
    await hide(`update public.product_offers set last_verified_at=now()-interval '200 days' where id='${f.o}'`,
      `update public.product_offers set last_verified_at=now() where id='${f.o}'`);
    await hide(`update public.product_offers set is_affiliate_eligible=false where id='${f.o}'`,
      `update public.product_offers set is_affiliate_eligible=true where id='${f.o}'`);
    await hide(`update public.markets set is_active=false where id='${f.market}'`,
      `update public.markets set is_active=true where id='${f.market}'`);
    await hide(`update public.products set lifecycle_status='archived' where id='${f.p}'`,
      `update public.products set lifecycle_status='active' where id='${f.p}'`);
    await hide(`update public.products set editorial_status='in_review' where id='${f.p}'`,
      `update public.products set editorial_status='published' where id='${f.p}'`);
    await hide(`update public.product_offers set offer_status='paused' where id='${f.o}'`,
      `update public.product_offers set offer_status='active' where id='${f.o}'`);
    // critical safety flag raised after publication
    await asOwner();
    await q(
      `insert into public.product_safety_flags (product_id, concern_type, severity, title)
       values ($1,'choking_hazard','critical','parts')`, [f.p]
    );
    expect(await offerRows(f.o)).toHaveLength(0);
    await asOwner();
    await exec(`delete from public.product_safety_flags where product_id='${f.p}';
                update public.products set safety_review_status='cleared' where id='${f.p}'`);
    expect(await offerRows(f.o)).toHaveLength(1);
  });

  it("prohibited price hides offer; conditional price is visible but nulled", async () => {
    const f = await seedOfferFixture("price");
    await asOwner();
    await q(`update public.product_offers set price_display_eligibility='prohibited' where id=$1`, [f.o]);
    expect(await offerRows(f.o)).toHaveLength(0);
    await asOwner();
    await q(`update public.product_offers set price_display_eligibility='conditional' where id=$1`, [f.o]);
    const rows = await offerRows(f.o);
    expect(rows).toHaveLength(1);
    expect(rows[0].price_amount_minor).toBeNull();
    expect(rows[0].price_currency).toBeNull();
  });

  it("blockers report stale verification", async () => {
    const f = await seedOfferFixture("blk");
    await asOwner();
    await q(`update public.product_offers set last_verified_at=now()-interval '200 days' where id=$1`, [f.o]);
    await asService(db);
    const b = (await q("select public.offer_publication_blockers($1) b", [f.o]))[0].b;
    expect(b).toContain("offer_verification_stale");
  });

  it("products.write cannot bypass publication columns directly", async () => {
    const f = await seedOfferFixture("col");
    const admin = await makeUser("admin");
    await asUser(db, admin);
    await expect(
      q(`update public.products set editorial_status='in_review' where id='${f.p}'`)
    ).rejects.toThrow(/permission denied/i);
    await expect(
      q(`update public.products set safety_review_status='flagged' where id='${f.p}'`)
    ).rejects.toThrow(/permission denied/i);
    await expect(
      q(`update public.products set lifecycle_status='archived' where id='${f.p}'`)
    ).rejects.toThrow(/permission denied/i);
    // ordinary editable columns still work
    await q(`update public.products set short_description='new desc' where id='${f.p}'`);
    // gate function rejects 'published' but allows workflow statuses
    await expect(
      exec(`select public.set_product_editorial_status('${f.p}','published')`)
    ).rejects.toThrow(/publish_product/);
    await exec(`select public.set_product_editorial_status('${f.p}','in_review')`);
    await asOwner();
    await q(`update public.products set editorial_status='published' where id='${f.p}'`);
  });

  it("safety reviewers use the controlled safety-status function", async () => {
    const f = await seedOfferFixture("saf");
    const researcher = await makeUser("researcher");
    await asUser(db, researcher);
    await exec(`select public.set_product_safety_status('${f.p}','in_review')`);
    await asOwner();
    const st = (await q(`select safety_review_status s from public.products where id='${f.p}'`))[0].s;
    expect(st).toBe("in_review");
    await q(`update public.products set safety_review_status='cleared' where id='${f.p}'`);
  });

  it("editorial workflow status is function-mediated", async () => {
    await asOwner();
    const [item] = await q(
      `insert into public.content_items (kind, slug, title) values ('journal_article','wf-item','T') returning id`
    );
    const editor = await makeUser("editor");
    await asUser(db, editor);
    await expect(
      q(`update public.content_items set workflow_status='ready_for_review' where id='${item.id}'`)
    ).rejects.toThrow(/permission denied/i);
    await expect(
      exec(`select public.set_content_workflow_status('${item.id}','published')`)
    ).rejects.toThrow(/publish_content_item/);
    await exec(`select public.set_content_workflow_status('${item.id}','ready_for_review')`);
  });

  it("content version submit/review is function-mediated and reviewer-bound", async () => {
    await asOwner();
    const [item] = await q(
      `insert into public.content_items (kind, slug, title) values ('journal_article','rev-item','T') returning id`
    );
    const editor = await makeUser("editor");
    const reviewer = await makeUser("reviewer");
    await asUser(db, editor);
    const [v] = await q(
      `insert into public.content_versions (content_item_id, version_number, title, body_markdown)
       values ($1,1,'T','body') returning id`, [item.id]
    );
    await exec(`select public.submit_content_version('${v.id}')`);
    await asUser(db, reviewer);
    await expect(
      q(`update public.content_versions set status='approved' where id='${v.id}'`)
    ).rejects.toThrow(/permission denied/i);
    await exec(`select public.review_content_version('${v.id}','approved','lgtm')`);
    await asOwner();
    const row = (await q(
      `select cv.status, cv.approved_by, cr.reviewer_id
       from public.content_versions cv
       join public.content_reviews cr on cr.content_version_id = cv.id
       where cv.id=$1`, [v.id]
    ))[0];
    expect(row.status).toBe("approved");
    expect(row.approved_by).toBe(reviewer);
    expect(row.reviewer_id).toBe(reviewer);
  });

  it("offer status and partner approval are segregated by permission", async () => {
    const f = await seedOfferFixture("perm");
    const admin = await makeUser("admin"); // affiliates.manage but NOT affiliates.approve
    await asUser(db, admin);
    await expect(
      q(`update public.product_offers set offer_status='paused' where id='${f.o}'`)
    ).rejects.toThrow(/permission denied/i);
    await exec(`select public.set_offer_status('${f.o}','paused')`);
    await exec(`select public.set_offer_status('${f.o}','active')`);
    await expect(
      q(`update public.merchants set status='suspended' where id='${f.m}'`)
    ).rejects.toThrow(/permission denied/i);
    await expect(
      exec(`select public.set_partner_status('merchant','${f.m}','suspended')`)
    ).rejects.toThrow(/affiliates.approve/);
    const sa = await makeUser("super_admin");
    await asUser(db, sa);
    await exec(`select public.set_partner_status('merchant','${f.m}','under_review')`);
    await exec(`select public.set_partner_status('merchant','${f.m}','approved')`);
    await exec(`select public.set_program_status('${f.prog}','paused')`);
    await exec(`select public.set_program_status('${f.prog}','active')`);
  });

  it("anon cannot execute transition functions directly", async () => {
    const f = await seedOfferFixture("rpc");
    await asAnon(db);
    await expect(exec(`select public.set_offer_status('${f.o}','paused')`)).rejects.toThrow();
    await expect(exec(`select public.publish_product('${f.p}')`)).rejects.toThrow();
  });
});

describe("public catalogue projections (0018)", () => {
  it("catalog view exposes only published products with safe fields", async () => {
    await asOwner();
    const pet = (await q("select id from public.pet_types where key='dog'"))[0].id;
    const cat = (await q("select id from public.categories where slug='training'"))[0].id;
    const brand = (await q(
      `insert into public.brands (slug,name,description) values ('b-cat','CatBrand','A real brand') returning id`
    ))[0].id;
    const [pub] = await q(
      `insert into public.products (slug,name,short_description,product_type,pet_type_id,brand_id,
         lifecycle_status,editorial_status,safety_review_status)
       values ('cat-pub','Zenith Harness','A well-made harness','physical',$1,$2,
         'active','published','cleared') returning id`, [pet, brand]
    );
    await q(`insert into public.product_categories (product_id,category_id,is_primary) values ($1,$2,true)`, [pub.id, cat]);
    await q(
      `insert into public.products (slug,name,product_type,pet_type_id,lifecycle_status,editorial_status)
       values ('cat-draft','Hidden Draft','physical',$1,'active','draft')`, [pet]
    );
    await asAnon(db);
    const rows = await q("select * from public.public_product_catalog where slug in ('cat-pub','cat-draft')");
    expect(rows).toHaveLength(1);
    expect(rows[0].slug).toBe("cat-pub");
    expect(rows[0].brand_name).toBe("CatBrand");
    expect(rows[0].primary_category_slug).toBe("training");
    expect(rows[0].search_vector).toBeTruthy();
    // internal fields must not exist on the projection
    expect(rows[0]).not.toHaveProperty("internal_notes");
    expect(rows[0]).not.toHaveProperty("research_status");
  });

  it("media/attributes/variants/needs projections enforce approval", async () => {
    await asOwner();
    const pet = (await q("select id from public.pet_types where key='dog'"))[0].id;
    const [p] = await q(
      `insert into public.products (slug,name,product_type,pet_type_id,lifecycle_status,editorial_status,safety_review_status)
       values ('proj-prod','Proj','physical',$1,'active','published','cleared') returning id`, [pet]
    );
    await q(`insert into public.product_media (product_id,storage_path,kind,approval_status,alt_text)
             values ($1,'a.jpg','image','approved','ok'),($1,'b.jpg','image','pending','no')`, [p.id]);
    const ad = (await q(
      `insert into public.attribute_definitions (key,name,data_type,enum_options)
       values ('dog_size','Dog size','enum','["small","large"]') returning id`
    ))[0].id;
    await q(`insert into public.product_attribute_values (product_id,attribute_id,value_status,value_enum)
             values ($1,$2,'verified','large')`, [p.id, ad]);
    // a second attribute on the same product with unknown status
    const ad2 = (await q(
      `insert into public.attribute_definitions (key,name,data_type) values ('washable','Washable','boolean') returning id`
    ))[0].id;
    await q(`insert into public.product_attribute_values (product_id,attribute_id,value_status)
             values ($1,$2,'unknown')`, [p.id, ad2]);
    await asAnon(db);
    const media = await q("select * from public.public_product_media where product_id=$1", [p.id]);
    expect(media).toHaveLength(1);
    expect(media[0].storage_path).toBe("a.jpg");
    const attrs = await q("select * from public.public_product_attributes where product_id=$1", [p.id]);
    expect(attrs.every((a: any) => a.value_status !== "unknown")).toBe(true);
    expect(attrs.every((a: any) => a.value_enum !== null || a.value_text !== null || a.value_number !== null || a.value_boolean !== null)).toBe(true);
  });

  it("search_discovery finds published products, categories and needs only", async () => {
    await asOwner();
    const pet = (await q("select id from public.pet_types where key='dog'"))[0].id;
    await q(
      `insert into public.products (slug,name,short_description,product_type,pet_type_id,lifecycle_status,editorial_status,safety_review_status)
       values ('srch-prod','Quokka Chew Toy','Durable natural chew','physical',$1,'active','published','cleared'),
              ('srch-draft','Quokka Secret','hidden draft','physical',$1,'active','draft','cleared')`, [pet]
    );
    await asAnon(db);
    const rows = await q("select * from public.search_discovery('quokka', 10)");
    const products = rows.filter((r: any) => r.kind === "product");
    expect(products.map((r: any) => r.href)).toContain("/products/srch-prod");
    expect(products.map((r: any) => r.href)).not.toContain("/products/srch-draft");
    expect(rows.every((r: any) => r.href && !r.href.includes("srch-draft"))).toBe(true);
    // category + need hits for a generic query
    const cats = await q("select * from public.search_discovery('training', 10)");
    expect(cats.some((r: any) => r.kind === "category" && r.href === "/dogs/training")).toBe(true);
    // empty/whitespace query returns nothing
    expect(await q("select * from public.search_discovery('   ', 10)")).toEqual([]);
  });
});

describe("SPEC-04 catalogue fixtures & security regressions", () => {
  it("digital product, multiple variants and categories project correctly", async () => {
    await asOwner();
    const pet = (await q("select id from public.pet_types where key='dog'"))[0].id;
    const cats = await q("select id,slug from public.categories where slug in ('training','toys-enrichment') order by slug");
    const brand = (await q(
      `insert into public.brands (slug,name) values ('b-spec04','Spec04 Brand') returning id`
    ))[0].id;
    const [p] = await q(
      `insert into public.products (slug,name,short_description,product_type,pet_type_id,brand_id,
         lifecycle_status,editorial_status,safety_review_status)
       values ('spec04-digital','Spec04 Course','Digital training course','digital',$1,$2,
         'active','published','cleared') returning id`, [pet, brand]
    );
    // product belongs to BOTH categories (multiple-category fixture)
    for (const c of cats) {
      await q(`insert into public.product_categories (product_id,category_id,is_primary)
               values ($1,$2,$3)`, [p.id, c.id, c.slug === "training"]);
    }
    // multiple variants
    await q(
      `insert into public.product_variants (product_id,name,size_label,sku)
       values ($1,'Basic','small','SKU-A'),($1,'Pro','large','SKU-B')`, [p.id]
    );
    await q(
      `insert into public.product_customer_needs (product_id, customer_need_id)
       select $1, id from public.customer_needs where slug in ('keep-my-dog-entertained','train-my-new-puppy')`,
      [p.id]
    );
    await asAnon(db);
    const row = (await q("select * from public.public_product_catalog where slug='spec04-digital'"))[0];
    expect(row.product_type).toBe("digital");
    expect(row.brand_name).toBe("Spec04 Brand");
    const variants = await q("select * from public.public_product_variants where product_id=$1 order by name", [p.id]);
    expect(variants.map((v: any) => v.name)).toEqual(["Basic", "Pro"]);
    const needs = await q("select need_slug from public.public_product_needs where product_id=$1 order by need_slug", [p.id]);
    expect(needs.map((n: any) => n.need_slug)).toEqual(["keep-my-dog-entertained", "train-my-new-puppy"]);
    const brands = await q("select * from public.public_brands where slug='b-spec04'");
    expect(brands).toHaveLength(1);
  });

  it("variants and media of unpublished products cannot leak", async () => {
    await asOwner();
    const pet = (await q("select id from public.pet_types where key='dog'"))[0].id;
    const [p] = await q(
      `insert into public.products (slug,name,product_type,pet_type_id,lifecycle_status,editorial_status)
       values ('spec04-draft','Draft Prod','physical',$1,'active','draft') returning id`, [pet]
    );
    await q(`insert into public.product_variants (product_id,name) values ($1,'leak')`, [p.id]);
    await q(`insert into public.product_media (product_id,storage_path,kind,approval_status)
             values ($1,'draft.jpg','image','approved')`, [p.id]);
    await asAnon(db);
    expect(await q("select * from public.public_product_variants where product_id=$1", [p.id])).toEqual([]);
    expect(await q("select * from public.public_product_media where product_id=$1", [p.id])).toEqual([]);
    expect(await q("select * from public.search_discovery('Draft Prod', 10)")).toEqual([]);
  });

  it("safety-blocked products vanish from every public surface", async () => {
    await asOwner();
    const pet = (await q("select id from public.pet_types where key='dog'"))[0].id;
    const [p] = await q(
      `insert into public.products (slug,name,short_description,product_type,pet_type_id,
         lifecycle_status,editorial_status,safety_review_status)
       values ('spec04-unsafe','Unsafe Gizmo','risky','physical',$1,'active','published','cleared') returning id`, [pet]
    );
    // critical + confirmed flag = hard publication blocker
    await q(
      `insert into public.product_safety_flags (product_id,concern_type,severity,title,verification_status,resolution_status)
       values ($1,'choking_hazard','critical','Hazard','confirmed','open')`, [p.id]
    );
    await asAnon(db);
    expect(await q("select * from public.public_product_catalog where slug='spec04-unsafe'")).toEqual([]);
    expect(await q("select * from public.search_discovery('Unsafe Gizmo', 10)")).toEqual([]);
    // resolving the flag alone does not restore — a reviewer must clear
    // the product's safety_review_status (mirrors set_product_safety_status)
    await asOwner();
    await q("update public.product_safety_flags set resolution_status='resolved', resolved_at=now()");
    expect((await q("select safety_review_status from public.products where slug='spec04-unsafe'"))[0].safety_review_status).toBe("flagged");
    await q("update public.products set safety_review_status='cleared' where slug='spec04-unsafe'");
    await asAnon(db);
    expect(await q("select slug from public.public_product_catalog where slug='spec04-unsafe'")).toHaveLength(1);
  });

  it("editorial score only appears when evidence is sufficient", async () => {
    await asOwner();
    const pet = (await q("select id from public.pet_types where key='dog'"))[0].id;
    const rubric = (await q(
      "select id from public.scoring_rubrics where key='physical-product-editorial' and status='active'"
    ))[0].id;
    const [p] = await q(
      `insert into public.products (slug,name,product_type,pet_type_id,lifecycle_status,editorial_status,safety_review_status)
       values ('spec04-score','Scored Prod','physical',$1,'active','published','cleared') returning id`, [pet]
    );
    await q(
      `insert into public.editorial_assessments (product_id,rubric_id,rubric_version,status,overall_score,evidence_sufficient)
       values ($1,$2,1,'complete',8.5,false)`, [p.id, rubric]
    );
    await asAnon(db);
    const row = (await q("select * from public.public_product_catalog where slug='spec04-score'"))[0];
    expect(row.editorial_score).toBeNull();
    // commercial scores stay private — anon cannot read the table at all
    await expect(q("select * from public.commercial_assessments")).rejects.toThrow();
  });

  it("expired offers disappear from the catalogue offer projection", async () => {
    await asOwner();
    const pet = (await q("select id from public.pet_types where key='dog'"))[0].id;
    const market = (await q("select id from public.markets where code='US'"))[0].id;
    const [m] = await q(`insert into public.merchants (slug,name,status) values ('m-spec04','M','approved') returning id`);
    const [p] = await q(
      `insert into public.products (slug,name,product_type,pet_type_id,lifecycle_status,editorial_status,safety_review_status)
       values ('spec04-offer','Offer Prod','physical',$1,'active','published','cleared') returning id`, [pet]
    );
    const [o] = await q(
      `insert into public.product_offers (product_id,merchant_id,market_id,offer_status,
         price_amount_minor,price_currency,price_display_eligibility,availability,
         last_verified_at,expires_at)
       values ($1,$2,$3,'active',1999,'USD','allowed','in_stock',now(),now()-interval '1 day') returning id`,
      [p.id, m.id, market]
    );
    await asAnon(db);
    expect(await q("select * from public.public_product_offers where id=$1", [o.id])).toEqual([]);
  });
});

describe("bootstrap & roles", () => {
  it("admin_bootstrap requires service role", async () => {
    const admin = await makeUser("admin");
    await asUser(db, admin);
    await expect(exec("select public.admin_bootstrap(p_email => 'x@y.z')")).rejects.toThrow(/permission denied|service role/i);
  });

  it("admin_bootstrap grants super_admin idempotently (service role)", async () => {
    await asOwner();
    const id = uid();
    await q("insert into auth.users (id, email) values ($1, $2)", [id, "boss@test.dev"]);
    await asService(db);
    await exec(`select public.admin_bootstrap(p_email => 'boss@test.dev')`);
    await exec(`select public.admin_bootstrap(p_email => 'boss@test.dev')`);
    const roles = await q(
      `select r.key from public.user_roles ur join public.roles r on r.id=ur.role_id where ur.user_id=$1`, [id]
    );
    expect(roles.map((r: any) => r.key)).toEqual(["super_admin"]);
    // and the new admin actually has permission
    await asUser(db, id);
    expect((await q("select public.has_permission('admin.roles.manage') h"))[0].h).toBe(true);
  });
});

describe("SPEC-05 assessments & media pipeline (0020)", () => {
  // Full editorial path: draft → submit → approve → publish, using the real
  // permission-checked functions (editor submits, reviewer approves+publishes).
  async function seedPublishedAssessment(tag: string) {
    await asOwner();
    const pet = (await q("select id from public.pet_types where key='dog'"))[0].id;
    const [p] = await q(
      `insert into public.products (slug,name,short_description,product_type,pet_type_id,
         lifecycle_status,editorial_status,safety_review_status)
       values ($1,$1,'d','physical',$2,'active','published','cleared') returning id`,
      [`pa-${tag}`, pet]
    );
    const [ci] = await q(
      `insert into public.content_items (kind,slug,title,workflow_status)
       values ('product_assessment',$1,$1,'draft') returning id`, [`ca-${tag}`]
    );
    const [cv] = await q(
      `insert into public.content_versions (content_item_id,version_number,title,body_markdown,status)
       values ($1,1,'Assessment body','Verdict: solid.','draft') returning id`, [ci.id]
    );
    await q(
      `insert into public.content_products (content_version_id,product_id,role) values ($1,$2,'subject')`,
      [cv.id, p.id]
    );
    // structured profile while the version is still a draft
    await q(
      `insert into public.product_assessment_profiles
         (content_version_id,verdict,assessment_summary,key_benefits,trade_offs,evidence_confidence)
       values ($1,'Recommended','A well-rounded choice.',
         '[{"text":"Durable build","basis":"evidence"}]',
         '[{"text":"Premium price","basis":"interpretation"}]','moderate')`,
      [cv.id]
    );
    const editor = await makeUser("editor");
    const reviewer = await makeUser("reviewer");
    await asUser(db, editor);
    await exec(`select public.submit_content_version('${cv.id}')`);
    await asUser(db, reviewer);
    await exec(`select public.review_content_version('${cv.id}','approved')`);
    await exec(`select public.publish_content_item('${ci.id}','${cv.id}')`);
    return { p: p.id as string, ci: ci.id as string, cv: cv.id as string };
  }

  it("publishes an assessment end-to-end and exposes it publicly", async () => {
    const f = await seedPublishedAssessment("ok");
    await asAnon(db);
    const rows = await q(
      "select * from public.public_product_assessments where product_id=$1", [f.p]
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].verdict).toBe("Recommended");
    expect(rows[0].key_benefits[0].basis).toBe("evidence");
    expect(rows[0].content_slug).toBe("ca-ok");
    // draft profile edits after approval are frozen
    await asOwner();
    await expect(
      exec(`update public.product_assessment_profiles set verdict='Changed'
            where content_version_id='${f.cv}'`)
    ).rejects.toThrow(/frozen|approved/);
  });

  it("keeps draft/unapproved/unpublished assessments invisible", async () => {
    await asOwner();
    const pet = (await q("select id from public.pet_types where key='dog'"))[0].id;
    const [p] = await q(
      `insert into public.products (slug,name,product_type,pet_type_id,lifecycle_status,editorial_status,safety_review_status)
       values ('pa-neg','Neg','physical',$1,'active','published','cleared') returning id`, [pet]
    );
    // draft content item — never published
    const [ciDraft] = await q(
      `insert into public.content_items (kind,slug,title) values ('product_assessment','ca-draft','D') returning id`
    );
    const [cvDraft] = await q(
      `insert into public.content_versions (content_item_id,version_number,title,status)
       values ($1,1,'T','draft') returning id`, [ciDraft.id]
    );
    await q(`insert into public.content_products (content_version_id,product_id,role) values ($1,$2,'subject')`, [cvDraft.id, p.id]);
    // approved version but item NOT published (no publication record)
    const [ciAppr] = await q(
      `insert into public.content_items (kind,slug,title,workflow_status) values ('product_assessment','ca-appr','A','approved') returning id`
    );
    const [cvAppr] = await q(
      `insert into public.content_versions (content_item_id,version_number,title,status,approved_at)
       values ($1,1,'T','approved',now()) returning id`, [ciAppr.id]
    );
    await q(`insert into public.content_products (content_version_id,product_id,role) values ($1,$2,'subject')`, [cvAppr.id, p.id]);
    await q(`insert into public.content_reviews (content_version_id,reviewer_id,decision)
             select $1,id,'approved' from public.profiles limit 1`, [cvAppr.id]);
    await asAnon(db);
    expect(await q("select * from public.public_product_assessments where product_id=$1", [p.id])).toEqual([]);
  });

  it("critical safety flag removes the published assessment immediately", async () => {
    const f = await seedPublishedAssessment("unsafe");
    await asOwner();
    await q(
      `insert into public.product_safety_flags (product_id,concern_type,severity,title,verification_status,resolution_status)
       values ($1,'choking_hazard','critical','Hazard','confirmed','open')`, [f.p]
    );
    await asAnon(db);
    expect(await q("select * from public.public_product_assessments where product_id=$1", [f.p])).toEqual([]);
    expect(await q("select * from public.public_product_score_breakdown where product_id=$1", [f.p])).toEqual([]);
  });

  it("score breakdown only exposes evidence-sufficient assessments", async () => {
    await asOwner();
    const pet = (await q("select id from public.pet_types where key='dog'"))[0].id;
    const rubric = (await q("select id from public.scoring_rubrics where key='physical-product-editorial' and status='active'"))[0].id;
    const crit = (await q("select id from public.scoring_criteria where rubric_id=$1 limit 1", [rubric]))[0].id;
    const [p] = await q(
      `insert into public.products (slug,name,product_type,pet_type_id,lifecycle_status,editorial_status,safety_review_status)
       values ('pa-score','Score','physical',$1,'active','published','cleared') returning id`, [pet]
    );
    const [a] = await q(
      `insert into public.editorial_assessments (product_id,rubric_id,rubric_version,status,overall_score,evidence_sufficient,assessed_at)
       values ($1,$2,1,'complete',7.5,true,now()) returning id`, [p.id, rubric]
    );
    await q(`insert into public.editorial_assessment_scores (assessment_id,criterion_id,score) values ($1,$2,8)`, [a.id, crit]);
    await asAnon(db);
    const rows = await q("select * from public.public_product_score_breakdown where product_id=$1", [p.id]);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows[0]).not.toHaveProperty("notes");
    expect(rows[0]).not.toHaveProperty("evidence_ids");
  });

  it("media assets: staff-only, status via functions, budget fails closed", async () => {
    await asOwner();
    const editor = await makeUser("editor");       // media.manage, no media.approve
    const reviewer = await makeUser("reviewer");   // media.approve
    const asset = (await q(
      `insert into public.media_generation_assets (category,source,prompt_text,idempotency_key,license_provenance)
       values ('lifestyle','manual_upload','a golden retriever','idem-1','staff-owned') returning id`
    ))[0].id;

    await asAnon(db);
    await expect(q("select * from public.media_generation_assets")).rejects.toThrow(/permission denied/i);

    // editor can read + insert but cannot update status directly (column grant)
    await asUser(db, editor);
    expect((await q("select id from public.media_generation_assets where id=$1", [asset])).length).toBe(1);
    await expect(
      exec(`update public.media_generation_assets set status='approved' where id='${asset}'`)
    ).rejects.toThrow(/permission denied/i);

    // lifecycle: requested → generating → staged → awaiting_review
    await exec(`select public.media_asset_begin_generation('${asset}')`);
    await exec(`select public.media_asset_mark_staged('${asset}','editorial-media-staging','a/b.png','hash','image/png',1024,800,600)`);
    await exec(`select public.media_asset_submit_for_review('${asset}')`);

    // editor lacks media.approve → review rejected
    await expect(
      exec(`select public.review_media_asset('${asset}','approved')`)
    ).rejects.toThrow(/forbidden/i);

    // reviewer approves; publish requires approved+staged content
    await asUser(db, reviewer);
    await exec(`select public.review_media_asset('${asset}','approved')`);
    // arbitrary public paths are rejected — path must be <category>/<asset_id>/<file>
    await expect(
      exec(`select public.publish_media_asset('${asset}','editorial-media','a/b.png')`)
    ).rejects.toThrow(/category|asset_id|path/i);
    await exec(`select public.publish_media_asset('${asset}','editorial-media','lifestyle/${asset}/published.png')`);
    const pub = (await q("select status,public_bucket,public_path from public.media_generation_assets where id=$1", [asset]))[0];
    expect(pub.status).toBe("published");
    expect(pub.public_bucket).toBe("editorial-media");

    // budget: permission check precedes budget check — reviewer lacks media perms
    await expect(
      exec(`select public.media_generation_budget_reserve('${uid()}','prov','model')`)
    ).rejects.toThrow(/forbidden/i);
    // anon cannot call budget functions at all
    await asAnon(db);
    await expect(exec(`select public.media_generation_budget_reserve('${uid()}','prov','model')`)).rejects.toThrow();
  });

  it("budget reservation derives cost from configured pricing; settlement is trusted-only", async () => {
    await asOwner();
    await q(`update public.ai_budget_limits set max_cost_minor=1000
             where scope='operation:image_generation' and period='monthly'`);
    const pricing = await seedImagePricing(500);
    const editor = await makeUser("editor");
    const admin = await makeUser("admin"); // holds ai.manage
    const [asset] = await q(
      `insert into public.media_generation_assets (category,source,prompt_text,idempotency_key,license_provenance)
       values ('lifestyle','ai_generated','p','idem-budget-1','ai-generated') returning id`
    );
    await asUser(db, editor);
    const id = (await q(
      `select public.media_generation_budget_reserve($1,$2,$3) as id`,
      [asset.id, pricing.providerKey, pricing.modelKey]
    ))[0].id;
    expect(id).toBeTruthy();
    // estimate + provider/model came from DB config, not caller input
    await asOwner();
    const ev = (await q(
      `select media_asset_id, requested_by, estimated_cost_minor, provider_id, model_id
       from public.ai_usage_events where id=$1`, [id]
    ))[0];
    expect(ev.media_asset_id).toBe(asset.id);
    expect(ev.requested_by).toBe(editor);
    expect(Number(ev.estimated_cost_minor)).toBe(500);
    expect(ev.provider_id).toBe(pricing.providerId);
    expect(ev.model_id).toBe(pricing.modelId);
    // requester can NO LONGER settle their own reservation (0022)
    await asUser(db, editor);
    await expect(
      exec(`select public.media_generation_budget_reconcile('${id}','succeeded',1)`)
    ).rejects.toThrow(/forbidden|settle|ai\.manage/i);
    // ai.manage settles; terminal rows then immutable, idempotent repeat ok
    await asUser(db, admin);
    await exec(`select public.media_generation_budget_reconcile('${id}','succeeded',420)`);
    await expect(
      exec(`select public.media_generation_budget_reconcile('${id}','failed',1)`)
    ).rejects.toThrow(/settled|already/i);
    await expect(
      exec(`select public.media_generation_budget_reconcile('${id}','succeeded',1)`)
    ).rejects.toThrow(/settled|already/i);
    await exec(`select public.media_generation_budget_reconcile('${id}','succeeded',420)`);
    await expect(
      exec(`select public.media_generation_budget_reconcile('${id}','succeeded',421)`)
    ).rejects.toThrow(/settled|already/i);
    await asOwner();
    const [asset2] = await q(
      `insert into public.media_generation_assets (category,source,prompt_text,idempotency_key)
       values ('lifestyle','ai_generated','p','idem-budget-2') returning id`
    );
    await asUser(db, editor);
    // spent 420 of 1000 → a second 500 reservation fits (920), a third doesn't
    await q(`select public.media_generation_budget_reserve($1,$2,$3)`,
      [asset2.id, pricing.providerKey, pricing.modelKey]);
    const [asset3] = await q(
      `insert into public.media_generation_assets (category,source,prompt_text,idempotency_key)
       values ('lifestyle','ai_generated','p','idem-budget-3') returning id`
    );
    await expect(
      exec(`select public.media_generation_budget_reserve('${asset3.id}','${pricing.providerKey}','${pricing.modelKey}')`)
    ).rejects.toThrow(/budget|exceeded/i);
    await asOwner();
    await q(`update public.ai_budget_limits set max_cost_minor=0
             where scope='operation:image_generation' and period='monthly'`);
  });
});

describe("SPEC-05A media hardening (0021)", () => {
  async function seedAsset(opts: { source?: string; status?: string; provenance?: string | null } = {}) {
    await asOwner();
    const [a] = await q(
      `insert into public.media_generation_assets
         (category,source,prompt_text,idempotency_key,license_provenance,status)
       values ('lifestyle',$1,'prompt',$2,$3,$4) returning id`,
      [opts.source ?? "ai_generated", `idem-${uid()}`, opts.provenance === undefined ? "test-license" : opts.provenance, opts.status ?? "requested"]
    );
    return a.id as string;
  }

  async function withBudget(cap: number, fn: () => Promise<void>) {
    await asOwner();
    await q(`update public.ai_budget_limits set max_cost_minor=$1
             where scope='operation:image_generation' and period='monthly'`, [cap]);
    try { await fn(); } finally {
      await asOwner();
      await q(`update public.ai_budget_limits set max_cost_minor=0
               where scope='operation:image_generation' and period='monthly'`);
    }
  }

  it("reservation requires a bound priced asset and rejects bad inputs", async () => {
    const editor = await makeUser("editor");
    const pricing = await seedImagePricing(100);
    const unpriced = await seedImagePricing(null);
    await asUser(db, editor);
    await expect(
      exec(`select public.media_generation_budget_reserve(null,'prov','model')`)
    ).rejects.toThrow(/bound to a media asset/i);
    await expect(
      exec(`select public.media_generation_budget_reserve('${uid()}','prov','model','usd')`)
    ).rejects.toThrow(/ISO|currency/i);
    await expect(
      exec(`select public.media_generation_budget_reserve('${uid()}','prov','model')`)
    ).rejects.toThrow(/not found/i);
    // provider/model must be enabled; pricing must be configured
    await expect(
      exec(`select public.media_generation_budget_reserve('${uid()}','no-such-prov','m')`)
    ).rejects.toThrow(/not found|provider/i);
    // manual-upload assets cannot consume generation budget
    const manual = await seedAsset({ source: "manual_upload" });
    await asUser(db, editor);
    await expect(
      exec(`select public.media_generation_budget_reserve('${manual}','${pricing.providerKey}','${pricing.modelKey}')`)
    ).rejects.toThrow(/manual uploads|requested state/i);
    // unknown pricing fails closed
    const priced = await seedAsset();
    await asUser(db, editor);
    await expect(
      exec(`select public.media_generation_budget_reserve('${priced}','${unpriced.providerKey}','${unpriced.modelKey}')`)
    ).rejects.toThrow(/pricing unknown/i);
    await asOwner();
  });

  it("only trusted callers can settle; requesters cannot self-reconcile", async () => {
    await withBudget(10000, async () => {
      const pricing = await seedImagePricing(100);
      const requester = await makeUser("editor");
      const other = await makeUser("editor");
      const asset = await seedAsset();
      await asUser(db, requester);
      const [r] = await q(
        `select public.media_generation_budget_reserve($1,$2,$3) as id`,
        [asset, pricing.providerKey, pricing.modelKey]
      );
      await asUser(db, other);
      await expect(
        exec(`select public.media_generation_budget_reconcile('${r.id}','failed')`)
      ).rejects.toThrow(/forbidden|settle|ai\.manage/i);
      await expect(
        exec(`select public.media_generation_budget_reconcile('${r.id}','succeeded',0)`)
      ).rejects.toThrow(/forbidden|settle|ai\.manage/i);
      // the requester cannot settle their OWN reservation either (0022)
      await asUser(db, requester);
      await expect(
        exec(`select public.media_generation_budget_reconcile('${r.id}','succeeded',0)`)
      ).rejects.toThrow(/forbidden|settle|ai\.manage/i);
      // trusted caller (service role) settles it
      await asService(db);
      await exec(`select public.media_generation_budget_reconcile('${r.id}','failed')`);
    });
  });

  it("pending → pending and non-terminal reconciles are rejected", async () => {
    await withBudget(10000, async () => {
      const pricing = await seedImagePricing(100);
      const requester = await makeUser("editor");
      const asset = await seedAsset();
      await asUser(db, requester);
      const [r] = await q(
        `select public.media_generation_budget_reserve($1,$2,$3) as id`,
        [asset, pricing.providerKey, pricing.modelKey]
      );
      await asService(db);
      await expect(
        exec(`select public.media_generation_budget_reconcile('${r.id}','pending')`)
      ).rejects.toThrow(/terminal/i);
      await expect(
        exec(`select public.media_generation_budget_reconcile('${r.id}','succeeded',-1)`)
      ).rejects.toThrow(/nonnegative/i);
    });
  });

  it("abandoned recovery: unbilled vs billing-unknown, interval validation", async () => {
    await withBudget(10000, async () => {
      const pricing = await seedImagePricing(100);
      const editor = await makeUser("editor");
      // Case 1: asset never left 'requested' → provider never invoked → unbilled
      const unbilledAsset = await seedAsset();
      // Case 2: asset reached 'generating' → billing outcome unknown
      const billedAsset = await seedAsset();
      // Case 3: fresh pending reservation — must NOT be recovered
      const freshAsset = await seedAsset();
      await asUser(db, editor);
      const ids: string[] = [];
      for (const a of [unbilledAsset, billedAsset, freshAsset]) {
        const [r] = await q(
          `select public.media_generation_budget_reserve($1,$2,$3) as id`,
          [a, pricing.providerKey, pricing.modelKey]
        );
        ids.push(r.id);
      }
      await asOwner();
      // advance the second asset past 'requested' (provider may have run)
      await q(`update public.media_generation_assets set status='generating' where id=$1`, [billedAsset]);
      await q(
        `update public.ai_usage_events set created_at = now() - interval '2 hours'
         where id = any($1::uuid[]) and id <> $2::uuid`,
        [ids, ids[2]]
      );
      // ordinary staff cannot run recovery
      await asUser(db, editor);
      await expect(
        exec(`select public.media_generation_reconcile_abandoned()`)
      ).rejects.toThrow(/forbidden|ai\.manage/i);
      // invalid intervals rejected
      await asService(db);
      for (const bad of ["0 seconds", "-1 hour", "8 days"]) {
        await expect(
          exec(`select public.media_generation_reconcile_abandoned(interval '${bad}')`)
        ).rejects.toThrow(/interval/i);
      }
      const n = (await q(`select public.media_generation_reconcile_abandoned(interval '1 hour')`))[0]
        .media_generation_reconcile_abandoned;
      expect(Number(n)).toBe(2);
      await asOwner();
      const rows = await q(
        `select id, request_status, actual_cost_minor, error_class
         from public.ai_usage_events where id = any($1::uuid[]) order by id`,
        [ids]
      );
      const byId = new Map<string, any>(rows.map((r: any) => [r.id as string, r]));
      // unbilled: failed at zero cost
      expect(byId.get(ids[0]!)!.request_status).toBe("failed");
      expect(Number(byId.get(ids[0]!)!.actual_cost_minor)).toBe(0);
      expect(byId.get(ids[0]!)!.error_class).toBe("abandoned_unbilled");
      // billing unknown: failed but estimate RETAINED (100)
      expect(byId.get(ids[1]!)!.request_status).toBe("failed");
      expect(Number(byId.get(ids[1]!)!.actual_cost_minor)).toBe(100);
      expect(byId.get(ids[1]!)!.error_class).toBe("abandoned_billing_unknown");
      // fresh reservation untouched
      expect(byId.get(ids[2]!)!.request_status).toBe("pending");
    });
  });

  it("billed failures keep counting toward the budget; unbilled do not", async () => {
    const billedSpend = async () => Number((await q(
      `select coalesce(sum(coalesce(actual_cost_minor, estimated_cost_minor)),0)::bigint s
       from public.ai_usage_events
       where operation='image_generation'
         and (request_status in ('pending','succeeded')
              or (request_status='failed' and coalesce(actual_cost_minor,0) > 0))
         and created_at >= date_trunc('month', now())`
    ))[0].s);
    await withBudget(100000, async () => {
      const pricing = await seedImagePricing(100);
      const editor = await makeUser("editor");
      const before = await billedSpend();
      // unbilled failure frees the budget
      const a1 = await seedAsset();
      await asUser(db, editor);
      const [r1] = await q(
        `select public.media_generation_budget_reserve($1,$2,$3) as id`,
        [a1, pricing.providerKey, pricing.modelKey]
      );
      await asService(db);
      await exec(`select public.media_generation_budget_reconcile('${r1.id}','failed',null)`);
      expect(await billedSpend()).toBe(before);
      // billing-unknown failure retains the estimate → counts 100
      const a2 = await seedAsset();
      await asUser(db, editor);
      const [r2] = await q(
        `select public.media_generation_budget_reserve($1,$2,$3) as id`,
        [a2, pricing.providerKey, pricing.modelKey]
      );
      await asOwner();
      await q(`update public.media_generation_assets set status='generating' where id=$1`, [a2]);
      await q(`update public.ai_usage_events set created_at = now() - interval '2 hours' where id=$1`, [r2.id]);
      await asService(db);
      await exec(`select public.media_generation_reconcile_abandoned(interval '1 hour')`);
      expect(await billedSpend()).toBe(before + 100);
      // cap exactly at current spend → any further reservation is blocked
      await q(`update public.ai_budget_limits set max_cost_minor=$1
               where scope='operation:image_generation' and period='monthly'`,
            [await billedSpend()]);
      const a3 = await seedAsset();
      await asUser(db, editor);
      await expect(
        exec(`select public.media_generation_budget_reserve('${a3}','${pricing.providerKey}','${pricing.modelKey}')`)
      ).rejects.toThrow(/budget|exceeded/i);
    });
  });

  it("publish requires approval, provenance, hash and a namespaced path", async () => {
    const reviewer = await makeUser("reviewer");
    const editor = await makeUser("editor");
    // staged but unapproved asset — publish must fail before any public copy
    const staged = await seedAsset({ status: "awaiting_review" });
    await asOwner();
    await q(
      `update public.media_generation_assets
       set staging_bucket='editorial-media-staging', staging_path='s/x.png',
           content_hash='h', license_provenance='test', reviewed_by=$1
       where id=$2`,
      [(await q(`select id from public.profiles limit 1`))[0].id, staged]
    );
    await asUser(db, reviewer);
    await expect(
      exec(`select public.publish_media_asset('${staged}','editorial-media','lifestyle/${staged}/p.png')`)
    ).rejects.toThrow(/approved|staged content/i);
    // approved asset without provenance cannot publish
    const noProv = await seedAsset({ status: "approved", provenance: null });
    await asOwner();
    await q(
      `update public.media_generation_assets
       set staging_bucket='editorial-media-staging', staging_path='s/y.png', content_hash='h'
       where id=$1`, [noProv]
    );
    await asUser(db, reviewer);
    await expect(
      exec(`select public.publish_media_asset('${noProv}','editorial-media','lifestyle/${noProv}/p.png')`)
    ).rejects.toThrow(/provenance/i);
    // arbitrary bucket/path abuse rejected even for approved assets
    const ok = await seedAsset({ status: "approved" });
    await asOwner();
    await q(
      `update public.media_generation_assets
       set staging_bucket='editorial-media-staging', staging_path='s/z.png',
           content_hash='h', license_provenance='test', reviewed_by=$1
       where id=$2`,
      [(await q(`select id from public.profiles limit 1`))[0].id, ok]
    );
    await asUser(db, reviewer);
    await expect(
      exec(`select public.publish_media_asset('${ok}','brand-assets','lifestyle/${ok}/p.png')`)
    ).rejects.toThrow(/public media bucket/i);
    await expect(
      exec(`select public.publish_media_asset('${ok}','editorial-media','other/${ok}/p.png')`)
    ).rejects.toThrow(/category|asset_id|path/i);
    await expect(
      exec(`select public.publish_media_asset('${ok}','editorial-media','lifestyle/${ok}/../escape.png')`)
    ).rejects.toThrow(/path|\.\./i);
    // editor (media.manage only) cannot publish at all
    await asUser(db, editor);
    await expect(
      exec(`select public.publish_media_asset('${ok}','editorial-media','lifestyle/${ok}/p.png')`)
    ).rejects.toThrow(/forbidden|media\.approve/i);
    // legitimate publish succeeds and is idempotent-blocked on re-publish
    await asUser(db, reviewer);
    await exec(`select public.publish_media_asset('${ok}','editorial-media','lifestyle/${ok}/published.png')`);
    const pub = (await q(
      `select status, public_bucket, public_path from public.media_generation_assets where id=$1`, [ok]
    ))[0];
    expect(pub.status).toBe("published");
    expect(pub.public_path).toBe(`lifestyle/${ok}/published.png`);
    await expect(
      exec(`select public.publish_media_asset('${ok}','editorial-media','lifestyle/${ok}/other.png')`)
    ).rejects.toThrow(/approved|staged content/i);
  });

  it("orphan recording refuses published assets; cleanup is elevated-only", async () => {
    const reviewer = await makeUser("reviewer");
    const ok = await seedAsset({ status: "published" });
    await asOwner();
    await q(
      `update public.media_generation_assets
       set public_bucket='editorial-media', public_path='lifestyle/x/published.png',
           staging_bucket='editorial-media-staging', staging_path='s/p.png'
       where id=$1`, [ok]
    );
    await asUser(db, reviewer);
    await expect(
      exec(`select public.media_asset_record_orphan('${ok}','editorial-media','lifestyle/x/published.png','cleanup failed')`)
    ).rejects.toThrow(/published|active/i);
    const orphan = await seedAsset({ status: "approved" });
    await asUser(db, reviewer);
    await exec(
      `select public.media_asset_record_orphan('${orphan}','editorial-media','lifestyle/${orphan}/stale.png','rollback failed')`
    );
    const orphans = await q(`select * from public.media_asset_orphans()`);
    expect(orphans.some((o: any) => o.id === orphan)).toBe(true);
    // cleanup requires staff media permissions — ordinary users are rejected
    const nobody = await makeUser();
    await asUser(db, nobody);
    await expect(
      exec(`select public.media_asset_clear_orphan('${orphan}')`)
    ).rejects.toThrow(/forbidden|media/i);
    // a permitted caller clears it and gets the recorded location back
    await asUser(db, reviewer);
    const cleared = await q(`select * from public.media_asset_clear_orphan('${orphan}')`);
    expect(cleared[0].orphan_path).toBe(`lifestyle/${orphan}/stale.png`);
    await expect(
      exec(`select public.media_asset_clear_orphan('${orphan}')`)
    ).rejects.toThrow(/no orphan/i);
  });

  it("orphan paths are asset-bound; cleanup rechecks live publications; public buckets reject direct writes", async () => {
    const reviewer = await makeUser("reviewer");
    const a = await seedAsset({ status: "approved" });
    const b = await seedAsset({ status: "approved" });
    await asUser(db, reviewer);
    // cross-asset path assignment rejected
    await expect(
      exec(`select public.media_asset_record_orphan('${a}','editorial-media','lifestyle/${b}/stolen.png','x')`)
    ).rejects.toThrow(/asset_id|filename|path/i);
    // non-public bucket rejected
    await expect(
      exec(`select public.media_asset_record_orphan('${a}','brand-assets','lifestyle/${a}/x.png','x')`)
    ).rejects.toThrow(/public media bucket/i);
    // traversal rejected
    await expect(
      exec(`select public.media_asset_record_orphan('${a}','editorial-media','lifestyle/${a}/../x.png','x')`)
    ).rejects.toThrow(/path|filename/i);
    // valid asset-namespaced record succeeds
    await exec(
      `select public.media_asset_record_orphan('${a}','editorial-media','lifestyle/${a}/orphan.png','rollback failed')`
    );
    // if the location becomes actively published, cleanup refuses
    await asOwner();
    await q(
      `update public.media_generation_assets
       set status='published', public_bucket='editorial-media',
           public_path='lifestyle/${a}/orphan.png'
       where id=$1`, [b]
    );
    await asUser(db, reviewer);
    await expect(
      exec(`select public.media_asset_clear_orphan('${a}')`)
    ).rejects.toThrow(/actively published/i);
    // 0022: no non-SELECT storage policy remains on the public media buckets
    const pols = await q(
      `select policyname, cmd, qual, with_check from pg_policies
       where schemaname='storage' and tablename='objects'`
    );
    const writes = pols.filter((p: any) =>
      p.cmd !== "SELECT" &&
      /bucket_id = '(product-media|editorial-media)'/.test(`${p.qual ?? ""} ${p.with_check ?? ""}`)
    );
    expect(writes).toEqual([]);
  });
});

describe("SPEC-06 admin workspace (0023)", () => {
  it("my_permissions returns only the caller's active permission keys", async () => {
    const reviewer = await makeUser("reviewer");
    await asUser(db, reviewer);
    const perms = (await q("select public.my_permissions() as k")).map((r: any) => r.k);
    expect(perms).toContain("safety.review");
    expect(perms).toContain("media.approve");
    expect(perms).toContain("products.read_internal");
    expect(perms).not.toContain("admin.roles.manage");
    expect(perms).not.toContain("products.write");
    expect(perms).not.toContain("ai.manage");

    const nobody = await makeUser();
    await asUser(db, nobody);
    expect(await q("select public.my_permissions() as k")).toEqual([]);

    await asAnon(db);
    await expect(q("select public.my_permissions()")).rejects.toThrow(
      /permission denied|forbidden/i
    );
  });

  it("role management: permission-gated, no self-grant, last super_admin protected", async () => {
    const sa1 = await makeUser("super_admin");
    const sa2 = await makeUser();
    const admin = await makeUser("admin"); // admin lacks admin.roles.manage
    const target = await makeUser();

    // 'admin' role does not hold admin.roles.manage — all grants rejected
    await asUser(db, admin);
    await expect(
      exec(`select public.admin_grant_role('${target}', 'analyst')`)
    ).rejects.toThrow(/forbidden|permission/i);
    await expect(
      exec(`select public.admin_grant_role('${target}', 'super_admin')`)
    ).rejects.toThrow(/forbidden|permission/i);

    // super_admin cannot grant roles to themselves
    await asUser(db, sa1);
    await expect(
      exec(`select public.admin_grant_role('${sa1}', 'analyst')`)
    ).rejects.toThrow(/yourself/i);

    // super_admin grants analyst and a second super_admin
    await exec(`select public.admin_grant_role('${target}', 'analyst')`);
    await exec(`select public.admin_grant_role('${sa2}', 'super_admin')`);
    const targetRoles = await q(
      `select r.key from public.user_roles ur join public.roles r on r.id = ur.role_id
       where ur.user_id = $1`, [target]
    );
    expect(targetRoles.map((r: any) => r.key)).toContain("analyst");

    // grant is audited
    const grants = await q(
      `select count(*)::int c from public.audit_events
       where operation = 'role.grant' and target_id = $1`, [target]
    );
    expect(grants[0].c).toBeGreaterThanOrEqual(1);

    // two super_admins exist — sa1 may revoke sa2's super_admin
    await exec(`select public.admin_revoke_role('${sa2}', 'super_admin')`);

    // sa1 is now the last super_admin: self-revoke blocked
    await asUser(db, sa1);
    await expect(
      exec(`select public.admin_revoke_role('${sa1}', 'super_admin')`)
    ).rejects.toThrow(/own roles|last active super_admin/i);

    // isolate sa1 as the ONLY super_admin (earlier suites seeded others),
    // then even the service role cannot remove the last one
    await asOwner();
    await q(
      `delete from public.user_roles ur
       using public.roles r
       where ur.role_id = r.id and r.key = 'super_admin' and ur.user_id <> $1`,
      [sa1]
    );
    await asService(db);
    await expect(
      exec(`select public.admin_revoke_role('${sa1}', 'super_admin')`)
    ).rejects.toThrow(/last active super_admin/i);

    // ordinary users cannot call the RPCs at all
    const nobody = await makeUser();
    await asUser(db, nobody);
    await expect(
      exec(`select public.admin_revoke_role('${sa1}', 'super_admin')`)
    ).rejects.toThrow(/forbidden|permission/i);
  });
});

describe("SPEC-06 atomic admin writes (0024)", () => {
  const uuidArr = (ids: string[]) => (ids.length ? `{${ids.join(",")}}` : "{}");

  async function refIds() {
    const [cat] = await q("select id from public.categories where is_active order by sort_order limit 1");
    const [cat2] = await q(
      "select id from public.categories where is_active and id <> $1 order by sort_order limit 1",
      [cat.id]
    );
    const [need] = await q("select id from public.customer_needs where is_active limit 1");
    const [need2] = await q(
      "select id from public.customer_needs where is_active and id <> $1 limit 1",
      [need.id]
    );
    const [market] = await q("select id from public.markets limit 1");
    const [pet] = await q("select id from public.pet_types limit 1");
    return { cat: cat.id, cat2: cat2.id, need: need.id, need2: need2.id, market: market.id, pet: pet.id };
  }

  async function saveProduct(
    fields: Record<string, unknown>,
    opts: { id?: string | null; primary?: string | null; cats?: string[]; needs?: string[] } = {}
  ) {
    const r = await db.query(
      `select public.admin_save_product($1, $2::jsonb, $3, $4::uuid[], $5::uuid[]) as id`,
      [
        opts.id ?? null,
        JSON.stringify(fields),
        opts.primary ?? null,
        uuidArr(opts.cats ?? []),
        uuidArr(opts.needs ?? []),
      ]
    );
    return r.rows[0].id as string;
  }

  it("creates a product with categories and needs atomically, as draft", async () => {
    const admin = await makeUser("admin");
    const { cat, need, pet } = await refIds();
    await asUser(db, admin);

    const productCount = (await q("select count(*)::int c from public.products"))[0].c;
    const id = await saveProduct(
      { name: "Atomic Test Bowl", slug: `atomic-bowl-${uid().slice(-6)}`, product_type: "physical", pet_type_id: pet },
      { primary: cat, cats: [cat], needs: [need] }
    );
    expect(id).toBeTruthy();

    const [p] = await q(
      "select lifecycle_status, editorial_status, safety_review_status, research_status from public.products where id = $1",
      [id]
    );
    expect(p.lifecycle_status).toBe("draft");
    expect(p.editorial_status).toBe("not_started");

    const cats = await q("select category_id, is_primary from public.product_categories where product_id = $1", [id]);
    expect(cats).toHaveLength(1);
    expect(cats[0].is_primary).toBe(true);
    const needs = await q("select customer_need_id from public.product_customer_needs where product_id = $1", [id]);
    expect(needs).toHaveLength(1);

    const audit = await q(
      "select count(*)::int c from public.audit_events where operation = 'product.create' and target_id = $1",
      [id]
    );
    expect(audit[0].c).toBe(1);
    expect((await q("select count(*)::int c from public.products"))[0].c).toBe(productCount + 1);
  });

  it("rolls back the entire create when an association id is invalid", async () => {
    const admin = await makeUser("admin");
    const { cat } = await refIds();
    const bogus = uid();
    await asUser(db, admin);

    const before = (await q("select count(*)::int c from public.products"))[0].c;
    await expect(
      saveProduct(
        { name: "Should Not Exist", slug: `rollback-${uid().slice(-6)}`, product_type: "physical" },
        { primary: cat, cats: [cat, bogus], needs: [] }
      )
    ).rejects.toThrow(/unknown|invalid/i);

    expect((await q("select count(*)::int c from public.products"))[0].c).toBe(before);
    // No orphan audit row for a rolled-back create.
    const audit = await q(
      "select count(*)::int c from public.audit_events where operation = 'product.create' and changes->>'slug' like 'rollback-%'"
    );
    expect(audit[0].c).toBe(0);
  });

  it("rolls back core+associations on update when a need id is invalid", async () => {
    const admin = await makeUser("admin");
    const { cat, cat2, need } = await refIds();
    await asUser(db, admin);

    const id = await saveProduct(
      { name: "Update Target", slug: `upd-${uid().slice(-6)}`, product_type: "physical" },
      { primary: cat, cats: [cat], needs: [need] }
    );

    // Valid update swaps categories atomically.
    await saveProduct(
      { name: "Update Target Renamed" },
      { id, primary: cat2, cats: [cat2], needs: [] }
    );
    const [p] = await q("select name from public.products where id = $1", [id]);
    expect(p.name).toBe("Update Target Renamed");
    const cats = await q("select category_id, is_primary from public.product_categories where product_id = $1", [id]);
    expect(cats).toHaveLength(1);
    expect(cats[0].category_id).toBe(cat2);

    // Invalid need id → whole update rolls back: name AND categories unchanged.
    await expect(
      saveProduct(
        { name: "Must Not Persist" },
        { id, primary: cat, cats: [cat], needs: [uid()] }
      )
    ).rejects.toThrow(/unknown|invalid/i);

    const [p2] = await q("select name from public.products where id = $1", [id]);
    expect(p2.name).toBe("Update Target Renamed");
    const cats2 = await q("select category_id from public.product_categories where product_id = $1", [id]);
    expect(cats2).toHaveLength(1);
    expect(cats2[0].category_id).toBe(cat2);
  });

  it("rejects primary category outside the assigned set and slug collisions", async () => {
    const admin = await makeUser("admin");
    const { cat, cat2 } = await refIds();
    await asUser(db, admin);

    const slug = `slugtest-${uid().slice(-6)}`;
    const id = await saveProduct(
      { name: "Slug Test", slug, product_type: "physical" },
      { primary: cat, cats: [cat] }
    );

    await expect(
      saveProduct({ name: "Other", slug: `${slug}-other`, product_type: "physical" }, { primary: cat2, cats: [cat] })
    ).rejects.toThrow(/primary category/i);

    await expect(
      saveProduct({ name: "Dup", slug, product_type: "physical" }, { cats: [cat] })
    ).rejects.toThrow(/already in use/i);
    expect(id).toBeTruthy();
  });

  it("admin_set_product_taxonomy replaces associations atomically", async () => {
    const admin = await makeUser("admin");
    const { cat, cat2, need, need2 } = await refIds();
    await asUser(db, admin);

    const id = await saveProduct(
      { name: "Tax Target", slug: `tax-${uid().slice(-6)}`, product_type: "physical" },
      { primary: cat, cats: [cat], needs: [need] }
    );

    // Bogus category → error, associations untouched.
    await expect(
      db.query(
        `select public.admin_set_product_taxonomy($1, $2, $3::uuid[], $4::uuid[])`,
        [id, cat2, uuidArr([cat2, uid()]), uuidArr([need2])]
      )
    ).rejects.toThrow(/unknown|invalid/i);
    const catsAfter = await q("select category_id from public.product_categories where product_id = $1", [id]);
    expect(catsAfter).toHaveLength(1);
    expect(catsAfter[0].category_id).toBe(cat);

    // Valid call swaps everything in one shot.
    await db.query(
      `select public.admin_set_product_taxonomy($1, $2, $3::uuid[], $4::uuid[])`,
      [id, cat2, uuidArr([cat2]), uuidArr([need, need2])]
    );
    const cats = await q("select category_id, is_primary from public.product_categories where product_id = $1", [id]);
    expect(cats).toHaveLength(1);
    expect(cats[0].is_primary).toBe(true);
    const needs = await q("select customer_need_id from public.product_customer_needs where product_id = $1 order by 1", [id]);
    expect(needs).toHaveLength(2);
  });

  it("admin_save_brand writes brand + markets atomically and rolls back on bad market", async () => {
    const admin = await makeUser("admin");
    const { market } = await refIds();
    await asUser(db, admin);

    const slug = `brand-${uid().slice(-6)}`;
    const [brand] = await db.query(
      `select public.admin_save_brand(null, $1::jsonb, $2::uuid[]) as id`,
      [JSON.stringify({ name: "Atomic Brand", slug, description: "", official_url: "", logo_url: "" }), uuidArr([market])]
    ).then((r: any) => r.rows);

    const bm = await q("select market_id, is_active from public.brand_markets where brand_id = $1", [brand.id]);
    expect(bm).toHaveLength(1);
    expect(bm[0].is_active).toBe(true);

    const before = await q("select name, official_url from public.brands where id = $1", [brand.id]);
    await expect(
      db.query(
        `select public.admin_save_brand($1, $2::jsonb, $3::uuid[])`,
        [
          brand.id,
          JSON.stringify({ name: "Renamed Brand", slug, description: "", official_url: "https://example.com", logo_url: "" }),
          uuidArr([uid()]),
        ]
      )
    ).rejects.toThrow(/unknown|invalid/i);

    // Rollback: brand row and brand_markets both unchanged.
    const after = await q("select name, official_url from public.brands where id = $1", [brand.id]);
    expect(after[0].name).toBe(before[0].name);
    expect(after[0].official_url).toBe(before[0].official_url);
    expect(await q("select count(*)::int c from public.brand_markets where brand_id = $1", [brand.id])).toEqual([
      { c: 1 },
    ]);
  });

  it("admin_save_need writes need + category links atomically and rolls back on bad category", async () => {
    const admin = await makeUser("admin");
    const { cat, pet } = await refIds();
    await asUser(db, admin);

    const slug = `need-${uid().slice(-6)}`;
    const [need] = await db.query(
      `select public.admin_save_need(null, $1::jsonb, $2::uuid[]) as id`,
      [
        JSON.stringify({ name: "Atomic Need", slug, description: "", pet_type_id: pet, sort_order: 5, is_active: true }),
        uuidArr([cat]),
      ]
    ).then((r: any) => r.rows);

    const links = await q("select category_id from public.category_customer_needs where customer_need_id = $1", [need.id]);
    expect(links).toHaveLength(1);

    await expect(
      db.query(
        `select public.admin_save_need($1, $2::jsonb, $3::uuid[])`,
        [
          need.id,
          JSON.stringify({ name: "Renamed Need", slug, description: "", pet_type_id: pet, sort_order: 9, is_active: true }),
          uuidArr([uid()]),
        ]
      )
    ).rejects.toThrow(/unknown|invalid/i);

    const [n] = await q("select name, sort_order from public.customer_needs where id = $1", [need.id]);
    expect(n.name).toBe("Atomic Need");
    expect(n.sort_order).toBe(5);
    expect(await q("select count(*)::int c from public.category_customer_needs where customer_need_id = $1", [need.id])).toEqual([
      { c: 1 },
    ]);
  });

  it("rejects callers without the required permission and anonymous callers", async () => {
    const { cat } = await refIds();
    const editor = await makeUser("editor"); // products.read_internal only — no products.write/taxonomy.manage
    await asUser(db, editor);
    await expect(
      saveProduct({ name: "Nope", slug: `nope-${uid().slice(-6)}`, product_type: "physical" }, { cats: [cat] })
    ).rejects.toThrow(/forbidden|permission/i);
    await expect(
      db.query(`select public.admin_save_brand(null, '{}'::jsonb, '{}'::uuid[])`)
    ).rejects.toThrow(/forbidden|permission/i);
    await expect(
      db.query(`select public.admin_save_need(null, '{}'::jsonb, '{}'::uuid[])`)
    ).rejects.toThrow(/forbidden|permission/i);

    await asAnon(db);
    await expect(
      db.query(`select public.admin_save_product(null, '{}'::jsonb)`)
    ).rejects.toThrow(/permission denied|forbidden/i);
  });
});

describe("SPEC-06 write hardening (0025)", () => {
  it("internal helpers are not directly executable by API roles", async () => {
    const admin = await makeUser("admin");
    const { cat } = await (async () => {
      const [c] = await q("select id from public.categories limit 1");
      return { cat: c.id };
    })();
    await asUser(db, admin);

    // Even a privileged admin cannot probe arbitrary relations through the
    // existence helper — it is internal-only now.
    await expect(
      db.query(`select public._admin_assert_uuids_exist($1::uuid[], 'public.products'::regclass, 'x')`, [
        `{${cat}}`,
      ])
    ).rejects.toThrow(/permission denied/i);
    await expect(
      db.query(`select public._admin_assert_uuids_exist('{}'::uuid[], 'public.audit_events'::regclass, 'x')`)
    ).rejects.toThrow(/permission denied/i);
    await expect(db.query(`select public._admin_require('products.write')`)).rejects.toThrow(
      /permission denied/i
    );

    await asService(db);
    await expect(
      db.query(`select public._admin_assert_uuids_exist('{}'::uuid[], 'public.categories'::regclass, 'x')`)
    ).rejects.toThrow(/permission denied/i);
  });

  it("admin RPCs still validate and write correctly through the locked-down helpers", async () => {
    const admin = await makeUser("admin");
    const [cat] = await q("select id from public.categories limit 1");
    const [need] = await q("select id from public.customer_needs limit 1");
    await asUser(db, admin);

    const id = await db
      .query(
        `select public.admin_save_product(null, $1::jsonb, $2, $3::uuid[], $4::uuid[]) as id`,
        [
          JSON.stringify({ name: "Hardening Check", slug: `hard-${uid().slice(-6)}`, product_type: "physical" }),
          cat.id,
          `{${cat.id}}`,
          `{${need.id}}`,
        ]
      )
      .then((r: any) => r.rows[0].id as string);
    expect(id).toBeTruthy();
    const links = await q("select count(*)::int c from public.product_customer_needs where product_id = $1", [id]);
    expect(links[0].c).toBe(1);
  });

  it("serialization guards are present: row locks and advisory lock in function bodies", async () => {
    await asOwner();
    const rows = await q(
      `select p.proname, p.prosrc from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'public' and p.proname in (
         'admin_save_product','admin_set_product_taxonomy','admin_save_brand',
         'admin_save_need','admin_revoke_role','_admin_assert_uuids_exist')`
    );
    const src = (name: string) => rows.find((r: any) => r.proname === name)?.prosrc ?? "";

    // Parent-row locks serialize concurrent taxonomy/core replacement.
    expect(src("admin_save_product")).toContain("for update");
    expect(src("admin_set_product_taxonomy")).toContain("for update");
    expect(src("admin_save_brand")).toContain("for update");
    expect(src("admin_save_need")).toContain("for update");
    // Last-super_admin count check is serialized.
    expect(src("admin_revoke_role")).toContain("pg_advisory_xact_lock");
    // Existence helper is relation-whitelisted.
    expect(src("_admin_assert_uuids_exist")).toContain("unsupported relation");
  });
});

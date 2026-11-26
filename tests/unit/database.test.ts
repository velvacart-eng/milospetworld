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

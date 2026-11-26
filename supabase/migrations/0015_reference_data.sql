-- 0015: controlled reference data (SPEC-03 §6, §12, §25, §24 group 14)
-- Only legitimate configuration: roles, permissions, role grants, markets,
-- pet types, taxonomy, customer needs, approved rubric, disabled flags.
-- NO fabricated products, offers, reviews, partnerships or findings.

-- ============ Roles ============
insert into public.roles (key, name, description, is_system, is_active) values
  ('super_admin', 'Super Administrator', 'Full system access including role management.', true, true),
  ('admin', 'Administrator', 'Operational administration; cannot manage roles.', true, true),
  ('researcher', 'Researcher', 'Manages research sources, evidence and claims.', true, true),
  ('editor', 'Editor', 'Creates and revises editorial drafts and assessments.', true, true),
  ('reviewer', 'Reviewer', 'Performs authorized reviews and publication approval.', true, true),
  ('analyst', 'Analyst', 'Access to analytics and commercial assessments.', true, true),
  ('customer', 'Customer', 'Future customer role — no permissions yet.', false, false),
  ('supplier_manager', 'Supplier Manager', 'Future dropshipping role — no permissions yet.', false, false)
on conflict (key) do nothing;

-- ============ Permissions ============
insert into public.permissions (key, name, group_name) values
  ('admin.roles.manage', 'Manage roles and permissions', 'admin'),
  ('admin.users.read', 'Read user and role assignments', 'admin'),
  ('admin.settings.manage', 'Manage system settings and feature flags', 'admin'),
  ('admin.audit.read', 'Read audit log', 'admin'),
  ('taxonomy.manage', 'Manage markets, pet types, categories, needs, brands', 'taxonomy'),
  ('products.read_internal', 'Read internal product data including drafts', 'catalogue'),
  ('products.write', 'Create and edit catalogue records', 'catalogue'),
  ('products.publish', 'Publish product recommendations', 'catalogue'),
  ('products.archive', 'Archive catalogue records', 'catalogue'),
  ('attributes.manage', 'Manage attribute definitions and values', 'catalogue'),
  ('media.manage', 'Manage media metadata and uploads', 'media'),
  ('media.approve', 'Approve media for publication', 'media'),
  ('affiliates.manage', 'Manage networks, merchants and programs', 'affiliate'),
  ('offers.manage', 'Manage product offers and price history', 'affiliate'),
  ('research.manage', 'Manage research sources, runs, tasks and evidence', 'research'),
  ('safety.review', 'Perform safety reviews and manage flags', 'safety'),
  ('scoring.manage', 'Manage scoring rubrics and criteria', 'scoring'),
  ('editorial.assess', 'Create editorial assessments', 'editorial'),
  ('editorial.write', 'Create and edit editorial content drafts', 'editorial'),
  ('editorial.review', 'Review editorial content', 'editorial'),
  ('content.publish', 'Publish approved content', 'editorial'),
  ('assessments.commercial.read', 'Read commercial assessments', 'commercial'),
  ('assessments.commercial.write', 'Write commercial assessments', 'commercial'),
  ('comparisons.manage', 'Manage product comparisons', 'editorial'),
  ('analytics.read', 'Read affiliate analytics', 'analytics'),
  ('ai.manage', 'Manage AI providers, models and budgets', 'ai'),
  ('jobs.manage', 'Manage background jobs', 'ai')
on conflict (key) do nothing;

-- ============ Role → permission grants ============
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.key = any (case r.key
  when 'super_admin' then array[
    'admin.roles.manage','admin.users.read','admin.settings.manage','admin.audit.read',
    'taxonomy.manage','products.read_internal','products.write','products.publish','products.archive',
    'attributes.manage','media.manage','media.approve','affiliates.manage','offers.manage',
    'research.manage','safety.review','scoring.manage','editorial.assess','editorial.write',
    'editorial.review','content.publish','assessments.commercial.read','assessments.commercial.write',
    'comparisons.manage','analytics.read','ai.manage','jobs.manage']
  when 'admin' then array[
    'admin.users.read','admin.settings.manage','admin.audit.read',
    'taxonomy.manage','products.read_internal','products.write','products.publish','products.archive',
    'attributes.manage','media.manage','media.approve','affiliates.manage','offers.manage',
    'research.manage','safety.review','scoring.manage','editorial.assess','editorial.write',
    'editorial.review','content.publish','assessments.commercial.read','assessments.commercial.write',
    'comparisons.manage','analytics.read','ai.manage','jobs.manage']
  when 'researcher' then array['research.manage','products.read_internal','safety.review']
  when 'editor' then array['editorial.write','editorial.assess','products.read_internal','media.manage']
  when 'reviewer' then array['editorial.review','content.publish','safety.review','media.approve','products.read_internal']
  when 'analyst' then array['analytics.read','assessments.commercial.read','assessments.commercial.write','products.read_internal']
  else array[]::text[]
end)
on conflict do nothing;

-- ============ Markets (SPEC-03 §6) ============
insert into public.markets (code, name, currency, locale, is_active) values
  ('US', 'United States', 'USD', 'en-US', true),
  ('GB', 'United Kingdom', 'GBP', 'en-GB', false),
  ('CA', 'Canada', 'CAD', 'en-CA', false),
  ('AU', 'Australia', 'AUD', 'en-AU', false)
on conflict (code) do nothing;

-- ============ Pet types ============
insert into public.pet_types (key, name, is_active, is_public) values
  ('dog', 'Dogs', true, true)
on conflict (key) do nothing;

-- ============ Categories ============
-- Backfill taxonomy linkage on rows seeded by supabase/seed.sql, then
-- reconcile display names with the approved SPEC-02 taxonomy. Slugs are
-- the stable public identifiers and must not change.
update public.categories c
set pet_type_id = (select id from public.pet_types where key = 'dog'),
    name = v.name,
    description = coalesce(v.description, c.description),
    sort_order = v.sort_order
from (values
  ('training',         'Training',              'Clickers, treat pouches, long lines and rewards that make learning stick.', 1),
  ('toys-enrichment',  'Toys & Enrichment',     'Puzzle toys, durable chews and fetch gear for a tired, happy dog.', 2),
  ('grooming',         'Grooming & Hygiene',    'Brushes, shampoos and coat-care essentials for every coat type.', 3),
  ('feeding',          'Feeding & Hydration',   'Bowls, slow feeders, hydration and mealtime accessories.', 4),
  ('walking-travel',   'Walking & Travel',      'Harnesses, leashes, carriers and travel gear for every adventure.', 5),
  ('smart-tech',       'Smart Pet Technology',  'Trackers, cameras and tech that keeps you connected to your dog.', 6),
  ('beds-comfort',     'Beds & Comfort',        'Orthopedic beds, crates and cozy spots for better rest.', 7)
) as v(slug, name, description, sort_order)
where c.slug = v.slug;

-- Ensure all seven exist even on a fresh database (seed.sql ordering safe).
insert into public.categories (slug, name, description, pet_type_id, sort_order, is_active)
select v.slug, v.name, v.description, pt.id, v.sort_order, true
from (values
  ('training',         'Training',              'Clickers, treat pouches, long lines and rewards that make learning stick.', 1),
  ('toys-enrichment',  'Toys & Enrichment',     'Puzzle toys, durable chews and fetch gear for a tired, happy dog.', 2),
  ('grooming',         'Grooming & Hygiene',    'Brushes, shampoos and coat-care essentials for every coat type.', 3),
  ('feeding',          'Feeding & Hydration',   'Bowls, slow feeders, hydration and mealtime accessories.', 4),
  ('walking-travel',   'Walking & Travel',      'Harnesses, leashes, carriers and travel gear for every adventure.', 5),
  ('smart-tech',       'Smart Pet Technology',  'Trackers, cameras and tech that keeps you connected to your dog.', 6),
  ('beds-comfort',     'Beds & Comfort',        'Orthopedic beds, crates and cozy spots for better rest.', 7)
) as v(slug, name, description, sort_order)
cross join public.pet_types pt
where pt.key = 'dog'
  and not exists (
    select 1 from public.categories c
    where c.pet_type_id = pt.id and c.slug = v.slug
  );

-- ============ Customer needs (12 approved, SPEC-02 §13) ============
insert into public.customer_needs (pet_type_id, slug, name, description, sort_order)
select pt.id, v.slug, v.name, v.description, v.sort_order
from public.pet_types pt
cross join (values
  ('keep-my-dog-entertained',      'Keep My Dog Entertained',      'Mental stimulation and enrichment for dogs left alone or needing activity.', 1),
  ('train-my-new-puppy',            'Train My New Puppy',            'Foundations for house training, manners and early learning.', 2),
  ('manage-shedding',               'Manage Shedding',               'Deshedding tools and grooming routines for heavy shedders.', 3),
  ('keep-paws-clean',               'Keep Paws Clean',               'Paw cleaners, balms and mud management after walks.', 4),
  ('improve-feeding-routines',      'Improve Feeding Routines',      'Slow feeders, puzzle feeders and portion control.', 5),
  ('monitor-my-dog',                'Monitor My Dog',                'Trackers, cameras and activity monitors.', 6),
  ('travel-with-my-dog',            'Travel With My Dog',            'Car safety, carriers and travel accessories.', 7),
  ('comfortable-space',             'Create a Comfortable Space',    'Beds, crates and quiet rest areas.', 8),
  ('improve-leash-manners',         'Improve Leash Manners',         'Harnesses, head halters and loose-leash training aids.', 9),
  ('affordable-essentials',         'Find Affordable Essentials',    'Budget-friendly core supplies that still meet safety standards.', 10),
  ('prepare-for-a-new-puppy',       'Prepare for a New Puppy',        'Starter kits and first-week essentials.', 11),
  ('gifts-for-dog-lovers',          'Find Gifts for Dog Lovers',     'Thoughtful gifts for the dog (and their human).', 12)
) as v(slug, name, description, sort_order)
where pt.key = 'dog'
on conflict (pet_type_id, slug) do nothing;

-- Map needs to categories (many-to-many where genuinely relevant).
insert into public.category_customer_needs (category_id, customer_need_id)
select c.id, n.id
from public.categories c
join public.customer_needs n on n.pet_type_id = c.pet_type_id
where (c.slug, n.slug) in (
  ('toys-enrichment', 'keep-my-dog-entertained'),
  ('training', 'train-my-new-puppy'),
  ('training', 'prepare-for-a-new-puppy'),
  ('grooming', 'manage-shedding'),
  ('grooming', 'keep-paws-clean'),
  ('feeding', 'improve-feeding-routines'),
  ('feeding', 'affordable-essentials'),
  ('smart-tech', 'monitor-my-dog'),
  ('walking-travel', 'travel-with-my-dog'),
  ('walking-travel', 'improve-leash-manners'),
  ('beds-comfort', 'comfortable-space'),
  ('training', 'affordable-essentials'),
  ('toys-enrichment', 'affordable-essentials'),
  ('toys-enrichment', 'gifts-for-dog-lovers'),
  ('beds-comfort', 'gifts-for-dog-lovers'),
  ('feeding', 'gifts-for-dog-lovers')
)
on conflict do nothing;

-- ============ Scoring rubrics (SPEC-03 §12) ============
-- Approved versioned physical-product editorial rubric.
insert into public.scoring_rubrics (key, name, applies_to_product_type, applies_to_channel, status, version, effective_from, notes)
values
  ('physical-product-editorial', 'Physical Product Editorial Rubric', 'physical', 'any', 'active', 1, '2026-01-01',
   'Versioned editorial rubric approved for physical products. Weights must sum to 100.'),
  ('digital-training-editorial', 'Digital Training Program Rubric (DRAFT)', 'digital', 'affiliate', 'draft', 1, null,
   'Draft rubric for digital dog-training programs. Requires editorial approval before activation.')
on conflict (key, version) do nothing;

insert into public.scoring_criteria (rubric_id, key, name, description, weight_pct, max_score, sort_order)
select r.id, v.key, v.name, v.description, v.weight_pct, v.max_score, v.sort_order
from public.scoring_rubrics r
cross join (values
  ('safety',                'Safety',                       'Absence of hazards, recall history, humane-design compliance.', 25.00, 10.0, 1),
  ('quality-durability',    'Quality & Durability',         'Materials, construction quality, expected lifespan.', 20.00, 10.0, 2),
  ('practical-usefulness',  'Practical Usefulness',         'How well it solves the stated need in daily use.', 20.00, 10.0, 3),
  ('customer-feedback',     'Customer Feedback',            'Aggregated verified customer sentiment and issues.', 15.00, 10.0, 4),
  ('value',                 'Value',                        'Quality relative to price.', 15.00, 10.0, 5),
  ('warranty-reliability',  'Warranty & Merchant Reliability','Warranty terms and merchant trustworthiness.', 5.00, 10.0, 6)
) as v(key, name, description, weight_pct, max_score, sort_order)
where r.key = 'physical-product-editorial' and r.version = 1
on conflict (rubric_id, key) do nothing;

insert into public.scoring_criteria (rubric_id, key, name, description, weight_pct, max_score, sort_order)
select r.id, v.key, v.name, v.description, v.weight_pct, v.max_score, v.sort_order
from public.scoring_rubrics r
cross join (values
  ('curriculum-quality',    'Curriculum Quality',           'Structure, progression and evidence-based methods.', 30.00, 10.0, 1),
  ('trainer-credibility',   'Trainer Credibility',          'Qualifications and methodology of the instructor.', 25.00, 10.0, 2),
  ('humane-methods',        'Humane, Reward-Based Methods', 'Force-free, reward-based training only.', 20.00, 10.0, 3),
  ('access-and-format',     'Access & Format',              'Platform usability, device support, accessibility.', 15.00, 10.0, 4),
  ('value',                 'Value',                        'Content depth relative to price.', 10.00, 10.0, 5)
) as v(key, name, description, weight_pct, max_score, sort_order)
where r.key = 'digital-training-editorial' and r.version = 1
on conflict (rubric_id, key) do nothing;

-- ============ Feature flags — everything disabled (SPEC-03 §6, §16, §20) ============
insert into public.feature_flags (key, description, enabled) values
  ('commerce.dropshipping',        'Future dropshipping / direct commerce. Keep disabled until SPEC-17+.', false),
  ('commerce.checkout',            'Direct checkout and payments. Disabled.', false),
  ('ai.research',                  'Automated AI research pipeline. Disabled — no external AI calls.', false),
  ('ai.content_generation',        'AI-assisted content drafting. Disabled.', false),
  ('affiliate.redirects',          'Public affiliate redirect endpoint. Disabled until tracking spec.', false),
  ('affiliate.imports',            'Affiliate conversion import pipeline. Disabled.', false)
on conflict (key) do nothing;

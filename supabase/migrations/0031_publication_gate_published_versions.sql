-- Fix publication deadlock: migration 0020 made publish_content_item() mark the
-- content version 'published', but product_publication_blockers() still required
-- cv.status = 'approved'. Since publish_content_item() runs before publish_product()
-- in the standard workflow, every new product assessment became unpublishable.
-- Accept 'published' as well — a published assessment version is strictly stronger
-- evidence of approval than an approved one.

create or replace function public.product_publication_blockers(p_product_id uuid)
returns text[]
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  p record;
  blockers text[] := '{}';
  v_has_primary_category boolean;
  v_evidence_count int;
  v_completed_assessment int;
  v_approved_content int;
begin
  select * into p from public.products where id = p_product_id;
  if not found then
    return array['product_not_found'];
  end if;

  -- Required identity fields.
  if coalesce(btrim(p.name), '') = '' or coalesce(btrim(p.slug), '') = ''
     or p.short_description is null or btrim(p.short_description) = '' then
    blockers := array_append(blockers, 'missing_identity_fields');
  end if;

  select exists (
    select 1 from public.product_categories pc
    where pc.product_id = p_product_id and pc.is_primary
  ) into v_has_primary_category;
  if not v_has_primary_category then
    blockers := array_append(blockers, 'missing_primary_category');
  end if;

  if p.lifecycle_status <> 'active' then
    blockers := array_append(blockers, 'lifecycle_not_active');
  end if;

  -- Required evidence exists.
  select count(*) into v_evidence_count
  from public.evidence_items where product_id = p_product_id;
  if v_evidence_count = 0 then
    blockers := array_append(blockers, 'no_evidence');
  end if;

  -- Editorial review complete: at least one completed editorial assessment.
  select count(*) into v_completed_assessment
  from public.editorial_assessments
  where product_id = p_product_id and status = 'complete';
  if v_completed_assessment = 0 then
    blockers := array_append(blockers, 'editorial_review_incomplete');
  end if;

  -- Safety review complete + no unresolved critical flag.
  if p.safety_review_status <> 'cleared' then
    blockers := array_append(blockers, 'safety_review_not_cleared');
  end if;
  if exists (
    select 1 from public.product_safety_flags f
    where f.product_id = p_product_id
      and f.severity = 'critical'
      and f.resolution_status = 'open'
      and f.verification_status in ('unverified', 'under_review', 'confirmed')
  ) then
    blockers := array_append(blockers, 'critical_safety_flag_open');
  end if;

  -- An approved (or already published) assessment content version must exist.
  select count(*) into v_approved_content
  from public.content_versions cv
  join public.content_items ci on ci.id = cv.content_item_id
  join public.content_products cp on cp.content_version_id = cv.id
  where cp.product_id = p_product_id
    and cp.role = 'subject'
    and ci.kind = 'product_assessment'
    and cv.status in ('approved', 'published');
  if v_approved_content = 0 then
    blockers := array_append(blockers, 'no_approved_assessment_version');
  end if;

  return blockers;
end;
$$;

revoke all on function public.product_publication_blockers(uuid) from public, anon;
grant execute on function public.product_publication_blockers(uuid) to authenticated, service_role;

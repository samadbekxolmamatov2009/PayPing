-- During onboarding, the app inserts the organization row and then, in a
-- second request, the organization_members row for its owner. The original
-- select policy only allowed members to see an organization, so the first
-- request's .select() after insert (which Postgres RLS also checks against
-- SELECT policies for RETURNING) failed: the owner isn't a member yet at
-- that point. The owner must always be able to see their own organization,
-- independent of whether a membership row exists.
drop policy if exists "org members can view organization" on public.organizations;
create policy "org members or owner can view organization" on public.organizations
  for select using (public.is_org_member(id) or owner_id = auth.uid());

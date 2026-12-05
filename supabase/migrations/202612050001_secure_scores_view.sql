begin;

-- Upgrade existing installations as well as fresh databases. Views owned by
-- postgres otherwise use the owner's permissions and may bypass table RLS.
alter view public.score_best_per_drill set (security_invoker = true);
revoke all on public.score_best_per_drill from public, anon;

-- classes_student_read consults class_enrollments. Avoid recursively evaluating
-- that policy when enrollments_teacher_all checks the class owner. This helper
-- only answers whether the current caller owns the specified class.
create or replace function public.is_class_owner(p_class_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.classes
    where id = p_class_id and teacher_user_id = (select auth.uid())
  );
$$;
revoke all on function public.is_class_owner(uuid) from public, anon, authenticated;
grant execute on function public.is_class_owner(uuid) to authenticated, service_role;

drop policy if exists enrollments_teacher_all on public.class_enrollments;
create policy enrollments_teacher_all
  on public.class_enrollments
  for all
  to authenticated
  using (public.is_class_owner(class_id))
  with check (public.is_class_owner(class_id));

commit;

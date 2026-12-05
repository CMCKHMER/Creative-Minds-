begin;
select plan(6);

-- Both UUIDs have the same eight-character prefix. The second signup used to
-- fail in the profile trigger, rolling back the auth user insertion.
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('eeeeeeee-0000-4000-8000-000000000001', 'member-collision-a@example.test', now(), '{"display_name":"First"}'::jsonb),
  ('eeeeeeee-0000-4000-8000-000000000002', 'member-collision-b@example.test', now(), '{"display_name":"Second"}'::jsonb);

select is((select count(*) from public.member_profiles where user_id in
  ('eeeeeeee-0000-4000-8000-000000000001', 'eeeeeeee-0000-4000-8000-000000000002')), 2::bigint,
  'both users receive a profile despite colliding UUID prefixes');
select is((select member_id from public.member_profiles where user_id = 'eeeeeeee-0000-4000-8000-000000000001'),
  'CMN-EEEEEEEE', 'first user keeps the original ID format');
select isnt((select member_id from public.member_profiles where user_id = 'eeeeeeee-0000-4000-8000-000000000002'),
  'CMN-EEEEEEEE', 'second user receives a different ID');
select matches((select member_id from public.member_profiles where user_id = 'eeeeeeee-0000-4000-8000-000000000002'),
  '^CMN-[0-9A-F]{8}$', 'retry preserves the short ID format');
select is((select display_name from public.member_profiles where user_id = 'eeeeeeee-0000-4000-8000-000000000002'),
  'Second', 'profile metadata is preserved');
select is((select count(*) from public.member_entitlements where user_id in
  ('eeeeeeee-0000-4000-8000-000000000001', 'eeeeeeee-0000-4000-8000-000000000002') and status = 'active'), 2::bigint,
  'both confirmed users receive an entitlement');

select * from finish();
rollback;

begin;
select plan(8);

-- Fixtures are inserted as the database owner; all assertions below switch to
-- the actual API role and JWT subject so RLS is evaluated for each caller.
insert into auth.users (id, email) values
  ('10000000-0000-0000-0000-000000000001', 'score-student-a@example.test'),
  ('10000000-0000-0000-0000-000000000002', 'score-student-b@example.test'),
  ('10000000-0000-0000-0000-000000000003', 'score-teacher-a@example.test'),
  ('10000000-0000-0000-0000-000000000004', 'score-teacher-b@example.test');

insert into public.classes (id, teacher_user_id, name, class_code) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000003', 'Class A', 'SCORE-A'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000004', 'Class B', 'SCORE-B');
insert into public.class_enrollments (class_id, student_user_id) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002');
insert into public.drill_attempts (user_id, class_id, drill_slug, drill_title, drill_source, score_pct) values
  ('10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'score-test', 'Score test', 'learning-games', 80),
  ('10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'score-test', 'Score test', 'learning-games', 90),
  ('10000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002', 'score-test', 'Score test', 'learning-games', 70);

select ok(not has_table_privilege('anon', 'public.score_best_per_drill', 'SELECT'),
  'anonymous users cannot query the score view');
select ok((select 'security_invoker=true' = any(reloptions) from pg_class where oid = 'public.score_best_per_drill'::regclass),
  'score view uses caller privileges');

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
select is((select count(*) from public.score_best_per_drill where drill_slug = 'score-test'), 1::bigint,
  'student sees only their own score');
select is((select best_score_pct from public.score_best_per_drill where drill_slug = 'score-test'), 90,
  'student sees their best score');
select is((select attempt_count from public.score_best_per_drill where drill_slug = 'score-test'), 2::bigint,
  'student sees their own attempt count');
select is((select count(*) from public.classes where id = '20000000-0000-0000-0000-000000000001'), 1::bigint,
  'enrolled student can read their class without RLS recursion');

select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000003', true);
select is((select count(*) from public.score_best_per_drill where drill_slug = 'score-test'), 1::bigint,
  'teacher sees scores only for their own class');
select is((select user_id from public.score_best_per_drill where drill_slug = 'score-test'),
  '10000000-0000-0000-0000-000000000001'::uuid,
  'teacher cannot see another class student score');

reset role;
select * from finish();
rollback;

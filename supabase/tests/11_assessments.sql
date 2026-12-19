-- Attack tests for 0010 (before and after assessments, case studies, collaborations). Every check states the SECURE expectation.
\set ON_ERROR_STOP on
\set AA 'e7e7e7e7-0000-4000-8000-0000000000e7'
\set AB 'e8e8e8e8-0000-4000-8000-0000000000e8'
\set AM 'e9e9e9e9-0000-4000-8000-0000000000e9'
insert into auth.users (id, email, raw_user_meta_data) values
  (:'AA', 'aa@example.com', '{"name":"aruzhan"}'), (:'AB', 'ab@example.com', '{"name":"bolat"}'), (:'AM', 'am@example.com', '{"name":"amod"}');
insert into public.app_admins (user_id) values (:'AM');
insert into public.school_partners (user_id, school_name, city, country, contact_role, students_est, list_publicly, message, contact_ok, status)
values (:'AB', 'Listed School', 'Astana', 'Kazakhstan', 'teacher', 40, true, 'We would like a robotics club', false, 'approved'),
       (:'AB', 'Unlisted School', 'Almaty', 'Kazakhstan', 'teacher', 20, false, 'We would like a robotics club', false, 'approved'),
       (:'AB', 'New School', 'Shymkent', 'Kazakhstan', 'teacher', 20, true, 'We would like a robotics club', false, 'new');
select id as listed from public.school_partners where school_name = 'Listed School' \gset
select id as unlisted from public.school_partners where school_name = 'Unlisted School' \gset
select id as pending from public.school_partners where school_name = 'New School' \gset

-- anon
select set_config('request.jwt.claim.sub', '', false);
set role anon;
select qa.deny('assess: anon cannot save a pre assessment', $q$select public.save_ftc_pre(1, 50)$q$);
select qa.deny('assess: anon cannot save a case study', format($q$select public.admin_save_case_study(%s, 'A long enough summary of the work', '', true)$q$, :'listed'));
select qa.deny('assess: anon cannot save a collaboration', $q$select public.admin_save_collaboration(null, 'Acme', 'company', 'Taught CAD to the team', current_date, true, true)$q$);
select qa.deny('assess: anon cannot read case study drafts', $q$select * from public.school_case_studies$q$);
select qa.deny('assess: anon cannot read collaboration drafts', $q$select * from public.stem_collaborations$q$);
select qa.deny('assess: anon cannot list moderator collaborations', $q$select * from public.admin_collaborations()$q$);
select qa.eq('assess: anon reads the assessment numbers', $q$select (public.impact_stats() -> 'assessments' ->> 'pairs')$q$, '0');
reset role;

-- a learner
set role authenticated;
select set_config('request.jwt.claim.sub', :'AA', false);
select qa.eq('assess: the first pre assessment is saved', $q$select public.save_ftc_pre(1, 40)::text$q$, 'true');
select qa.eq('assess: a second pre assessment is ignored', $q$select public.save_ftc_pre(1, 100)::text$q$, 'false');
select qa.eq('assess: the pre score stays the first one', format($q$select score::text from public.ftc_progress where user_id = %L and lesson = 'l1-pre'$q$, :'AA'), '40');
select qa.deny('assess: save_ftc_progress refuses pre ids', $q$select public.save_ftc_progress('l1-pre', 100)$q$);
select qa.deny('assess: a level outside 1 to 5 is refused', $q$select public.save_ftc_pre(6, 50)$q$);
select qa.deny('assess: a score above 100 is refused', $q$select public.save_ftc_pre(2, 101)$q$);
select public.save_ftc_progress('l1-check', 90);
select public.save_ftc_progress('l2-check', 80);
select qa.eq('assess: no pre assessment after the level check', $q$select public.save_ftc_pre(2, 10)::text$q$, 'false');
select qa.deny('assess: a learner cannot save a case study', format($q$select public.admin_save_case_study(%s, 'A long enough summary of the work', '', true)$q$, :'listed'));
select qa.deny('assess: a learner cannot save a collaboration', $q$select public.admin_save_collaboration(null, 'Acme', 'company', 'Taught CAD to the team', current_date, true, true)$q$);
select qa.deny('assess: a learner cannot delete a collaboration', $q$select public.admin_delete_collaboration(1)$q$);
select qa.deny('assess: a learner cannot list case study drafts', $q$select * from public.admin_case_studies()$q$);
select qa.deny('assess: a learner cannot read case study rows', $q$select * from public.school_case_studies$q$);
reset role;
select qa.eq('assess: before and after averages', $q$select public.impact_stats() -> 'assessments' ->> 'pairs' || '/' || (public.impact_stats() -> 'assessments' ->> 'avg_pre') || '/' || (public.impact_stats() -> 'assessments' ->> 'avg_post')$q$,
  (select count(*) || '/' || round(avg(p.score)) || '/' || round(avg(c.score)) from public.ftc_progress p
     join public.ftc_progress c on c.user_id = p.user_id and c.lesson = left(p.lesson, 2) || '-check' where p.lesson ~ '^l[1-5]-pre\Z'));
select qa.eq('assess: pre assessments are not counted as lessons', $q$select ((public.impact_stats() ->> 'lessons_passed')::int = (select count(*) from public.ftc_progress where score >= 70 and lesson !~ '-(check|pre)\Z') and (public.first_pathway_stats() ->> 'lessons_passed')::int = (select count(*) from public.ftc_progress where score >= 70 and lesson !~ '-(check|pre)\Z'))::text$q$, 'true');

-- the school that applied cannot read drafts about itself
set role authenticated;
select set_config('request.jwt.claim.sub', :'AM', false);
select public.admin_save_case_study(:'listed', 'Twenty students built their first robot in six weeks', 'A new club meets weekly', false);
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', :'AB', false);
select qa.deny('assess: the applicant cannot read the draft', $q$select * from public.school_case_studies$q$);
select qa.eq('assess: unpublished case studies stay private', $q$select count(*)::text from public.public_case_studies()$q$, '0');
reset role;

-- moderator
set role authenticated;
select set_config('request.jwt.claim.sub', :'AM', false);
select qa.deny('assess: no case study for a school that is not listed', format($q$select public.admin_save_case_study(%s, 'A long enough summary of the work', '', true)$q$, :'unlisted'));
select qa.deny('assess: no case study for a school that is not approved', format($q$select public.admin_save_case_study(%s, 'A long enough summary of the work', '', true)$q$, :'pending'));
select qa.deny('assess: a missing school is refused', $q$select public.admin_save_case_study(999999, 'A long enough summary of the work', '', true)$q$);
select qa.deny('assess: a too short summary is refused', format($q$select public.admin_save_case_study(%s, 'short', '', true)$q$, :'listed'));
select public.admin_save_case_study(:'listed', 'Twenty students built their first robot in six weeks', 'A new club meets weekly', true);
select qa.eq('assess: a moderator lists case studies', $q$select count(*)::text from public.admin_case_studies()$q$, '1');
select qa.deny('assess: publishing without consent is refused', $q$select public.admin_save_collaboration(null, 'Acme Robotics', 'company', 'Taught CAD to the team', current_date, false, true)$q$);
select qa.deny('assess: a future date is refused', $q$select public.admin_save_collaboration(null, 'Acme Robotics', 'company', 'Taught CAD to the team', current_date + 1, true, false)$q$);
select qa.deny('assess: an unknown partner kind is refused', $q$select public.admin_save_collaboration(null, 'Acme Robotics', 'robot', 'Taught CAD to the team', current_date, true, false)$q$);
select public.admin_save_collaboration(null, 'Draft Partner', 'engineer', 'Reviewed the drivetrain design', current_date, false, false);
select public.admin_save_collaboration(null, 'Acme Robotics', 'company', 'Taught CAD to the team', current_date, true, true) as collab \gset
select qa.deny('assess: updating a missing collaboration is refused', $q$select public.admin_save_collaboration(999999, 'Acme Robotics', 'company', 'Taught CAD to the team', current_date, true, true)$q$);
select qa.eq('assess: a moderator lists every collaboration', $q$select count(*)::text from public.admin_collaborations()$q$, '2');
reset role;
select qa.deny('assess: the table refuses a published row without consent', $q$insert into public.stem_collaborations (partner_name, partner_kind, activity, held_on, consent_to_list, published) values ('Sneaky', 'other', 'No consent given at all', current_date, false, true)$q$);

set role anon;
select set_config('request.jwt.claim.sub', '', false);
select qa.eq('assess: the public sees only the published case study', $q$select string_agg(school_name, ',') from public.public_case_studies()$q$, 'Listed School');
select qa.eq('assess: the public sees only published collaborations', $q$select string_agg(partner_name, ',') from public.public_collaborations()$q$, 'Acme Robotics');
reset role;

-- a banned applicant's case study disappears, an unlisted school too
update public.users set banned = true where id = :'AB';
select qa.eq('assess: case studies of banned makers are hidden', $q$select count(*)::text from public.public_case_studies()$q$, '0');
update public.users set banned = false where id = :'AB';
update public.school_partners set list_publicly = false where id = :'listed';
select qa.eq('assess: a school that withdrew from the list is hidden', $q$select count(*)::text from public.public_case_studies()$q$, '0');
update public.school_partners set list_publicly = true where id = :'listed';

set role authenticated;
select set_config('request.jwt.claim.sub', :'AM', false);
select public.admin_delete_collaboration(:'collab');
select qa.eq('assess: a deleted collaboration is gone', $q$select count(*)::text from public.public_collaborations()$q$, '0');
reset role;

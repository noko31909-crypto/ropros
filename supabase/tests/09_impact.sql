-- Attack tests for 0008 (outreach evidence, school partners, mentors, impact numbers). Every check states the SECURE expectation.
\set ON_ERROR_STOP on
\set IA 'b1b1b1b1-0000-4000-8000-0000000000b1'
\set IB 'b2b2b2b2-0000-4000-8000-0000000000b2'
\set IM 'b3b3b3b3-0000-4000-8000-0000000000b3'
insert into auth.users (id, email, raw_user_meta_data) values
  (:'IA', 'ia@example.com', '{"name":"inkar"}'), (:'IB', 'ib@example.com', '{"name":"ivan"}'), (:'IM', 'im@example.com', '{"name":"imod"}');
insert into public.app_admins (user_id) values (:'IM');
insert into public.outreach_events (user_id, title, kind, held_on, people_reached, new_to_first, notes)
values (:'IB', 'Library demo', 'demo', current_date - 3, 40, 12, 'private note');
insert into public.school_partners (user_id, school_name, city, country, contact_role, students_est, list_publicly, message, contact_ok)
values (:'IB', 'School 7', 'Almaty', 'Kazakhstan', 'teacher', 30, false, 'We want a robotics club', false);
insert into public.mentor_profiles (user_id, expertise, languages, bio, adult_confirmed)
values (:'IB', array['programming'], array['ru'], 'Java programmer, FTC alumni', true);
insert into public.mentorship_requests (user_id, topic, language, message) values (:'IB', 'cad', 'en', 'Help me with Onshape');

select set_config('request.jwt.claim.sub', '', false);
set role anon;
select qa.deny('impact: anon cannot submit an event', $q$select public.submit_outreach_event('Demo day', 'demo', current_date, null, 10, 2, null)$q$);
select qa.deny('impact: anon cannot apply as a school', $q$select public.apply_school_partner('School', 'City', 'Country', 'teacher', 10, true, 'Please partner with us', true)$q$);
select qa.deny('impact: anon cannot save a mentor profile', $q$select public.save_mentor_profile(array['cad'], array['en'], null, 'I can teach CAD to students', true)$q$);
select qa.deny('impact: anon cannot request a mentor', $q$select public.request_mentorship('cad', 'en', 'Help me with Onshape')$q$);
select qa.deny('impact: anon cannot read events', $q$select * from public.outreach_events$q$);
select qa.deny('impact: anon cannot read school applications', $q$select * from public.school_partners$q$);
select qa.deny('impact: anon cannot read mentor profiles', $q$select * from public.mentor_profiles$q$);
select qa.deny('impact: anon cannot read mentorship requests', $q$select * from public.mentorship_requests$q$);
select qa.deny('impact: anon cannot read the moderation queue', $q$select public.admin_impact_queue()$q$);
select qa.eq('impact: anon sees no unverified evidence', $q$select count(*)::text from public.public_outreach_evidence()$q$, '0');
select qa.eq('impact: anon sees no unapproved schools', $q$select count(*)::text from public.public_school_partners()$q$, '0');
select qa.eq('impact: anon sees no unapproved mentors', $q$select count(*)::text from public.public_mentors()$q$, '0');
select qa.eq('impact: unverified events are not counted', $q$select (public.impact_stats() ->> 'people_reached')$q$, '0');
select qa.eq('impact: the numbers cover twelve months', $q$select jsonb_array_length(public.impact_stats() -> 'months')::text$q$, '12');
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', :'IA', false);
select qa.eq('impact: a maker sees no one else''s events', 'select count(*) from public.outreach_events', '0');
select qa.eq('impact: a maker sees no one else''s school applications', 'select count(*) from public.school_partners', '0');
select qa.eq('impact: a maker sees no one else''s mentor profile', 'select count(*) from public.mentor_profiles', '0');
select qa.eq('impact: a maker sees no one else''s mentorship requests', 'select count(*) from public.mentorship_requests', '0');
select qa.deny('impact: no direct event inserts', 'insert into public.outreach_events (user_id, title, kind, held_on, people_reached, new_to_first, status) values (auth.uid(), ''Fake'', ''demo'', current_date, 9999, 9999, ''verified'')');
select qa.deny('impact: no direct event updates', 'update public.outreach_events set status = ''verified''');
select qa.deny('impact: no direct school inserts', 'insert into public.school_partners (user_id, school_name, city, country, contact_role, students_est, message, status) values (auth.uid(), ''Fake'', ''City'', ''Country'', ''teacher'', 1, ''0123456789'', ''approved'')');
select qa.deny('impact: no direct mentor inserts', 'insert into public.mentor_profiles (user_id, expertise, languages, bio, adult_confirmed, status) values (auth.uid(), array[''cad''], array[''en''], ''01234567890123456789'', true, ''approved'')');
select qa.deny('impact: no direct mentorship inserts', 'insert into public.mentorship_requests (user_id, topic, language, message) values (auth.uid(), ''cad'', ''en'', ''0123456789'')');
select qa.deny('impact: an event in the future is refused', $q$select public.submit_outreach_event('Future demo', 'demo', current_date + 1, null, 10, 2, null)$q$);
select qa.deny('impact: an event before 2020 is refused', $q$select public.submit_outreach_event('Old demo', 'demo', date '2019-12-31', null, 10, 2, null)$q$);
select qa.deny('impact: more new to FIRST than reached is refused', $q$select public.submit_outreach_event('Demo day', 'demo', current_date, null, 10, 11, null)$q$);
select qa.deny('impact: negative reach is refused', $q$select public.submit_outreach_event('Demo day', 'demo', current_date, null, -1, 0, null)$q$);
select qa.deny('impact: huge reach is refused', $q$select public.submit_outreach_event('Demo day', 'demo', current_date, null, 10001, 0, null)$q$);
select qa.deny('impact: unknown event kind is refused', $q$select public.submit_outreach_event('Demo day', 'party', current_date, null, 10, 0, null)$q$);
select qa.deny('impact: too long notes are refused', $q$select public.submit_outreach_event('Demo day', 'demo', current_date, null, 10, 0, repeat('a', 1001))$q$);
select public.submit_outreach_event('Workshop ' || g, 'workshop', current_date, 'Almaty', 20, 5, null) from generate_series(1, 10) g;
select qa.deny('impact: at most 10 events a day', $q$select public.submit_outreach_event('One more', 'workshop', current_date, null, 20, 5, null)$q$);
select qa.eq('impact: new events wait for review', $q$select count(*) filter (where status = 'pending')::text from public.outreach_events$q$, '10');
select qa.deny('impact: a maker cannot verify an event', $q$select public.verify_outreach_event(1, 'verified')$q$);
select qa.deny('impact: a maker cannot list all events', $q$select * from public.admin_outreach_events()$q$);
select qa.deny('impact: unknown school role is refused', $q$select public.apply_school_partner('School', 'City', 'Country', 'principal_ai', 10, true, 'Please partner with us', true)$q$);
select qa.deny('impact: too many students is refused', $q$select public.apply_school_partner('School', 'City', 'Country', 'teacher', 5001, true, 'Please partner with us', true)$q$);
select qa.deny('impact: short school message is refused', $q$select public.apply_school_partner('School', 'City', 'Country', 'teacher', 10, true, 'hi', true)$q$);
select public.apply_school_partner('School ' || g, 'Astana', 'Kazakhstan', 'teacher', 25, true, 'We would like to start a club', true) from generate_series(1, 2) g;
select qa.deny('impact: at most 2 school applications a day', $q$select public.apply_school_partner('School 3', 'Astana', 'Kazakhstan', 'teacher', 25, true, 'We would like to start a club', true)$q$);
select qa.deny('impact: a maker cannot approve a school', $q$select public.set_school_partner_status(1, 'approved')$q$);
select qa.deny('impact: a maker cannot list school applications', $q$select * from public.admin_school_partners()$q$);
select qa.deny('impact: a mentor must confirm they are an adult', $q$select public.save_mentor_profile(array['cad'], array['en'], null, 'I can teach CAD to students', false)$q$);
select qa.deny('impact: unknown expertise is refused', $q$select public.save_mentor_profile(array['hacking'], array['en'], null, 'I can teach CAD to students', true)$q$);
select qa.deny('impact: empty expertise is refused', $q$select public.save_mentor_profile(array[]::text[], array['en'], null, 'I can teach CAD to students', true)$q$);
select qa.deny('impact: unknown language is refused', $q$select public.save_mentor_profile(array['cad'], array['de'], null, 'I can teach CAD to students', true)$q$);
select qa.deny('impact: short bio is refused', $q$select public.save_mentor_profile(array['cad'], array['en'], null, 'short', true)$q$);
select public.save_mentor_profile(array['cad', 'cad', 'mechanical'], array['en'], 'Almaty', 'I can teach CAD to students', true);
select qa.eq('impact: a new mentor profile waits for review', $q$select status || ':' || array_to_string(expertise, ',') from public.mentor_profiles$q$, 'pending:cad,mechanical');
select qa.deny('impact: a maker cannot approve a mentor', format($q$select public.set_mentor_status(%L, 'approved')$q$, :'IA'));
select qa.deny('impact: a maker cannot list mentor profiles', $q$select * from public.admin_mentor_profiles()$q$);
select qa.deny('impact: unknown mentorship topic is refused', $q$select public.request_mentorship('homework', 'en', 'Please do my homework')$q$);
select public.request_mentorship('programming', 'ru', 'How do I use encoders?') from generate_series(1, 3);
select qa.deny('impact: at most 3 mentorship requests a day', $q$select public.request_mentorship('programming', 'ru', 'How do I use encoders?')$q$);
select qa.deny('impact: a maker cannot match a mentor', $q$select public.set_mentorship_request(1, 'matched', null)$q$);
select qa.deny('impact: a maker cannot list mentorship requests', $q$select * from public.admin_mentorship_requests()$q$);
select qa.deny('impact: a maker cannot read the moderation queue', $q$select public.admin_impact_queue()$q$);
reset role;
update public.users set banned = true where id = :'IB';
set role authenticated;
select set_config('request.jwt.claim.sub', :'IB', false);
select qa.deny('impact: a banned maker cannot submit events', $q$select public.submit_outreach_event('Demo day', 'demo', current_date, null, 10, 2, null)$q$);
select qa.deny('impact: a banned maker cannot apply as a school', $q$select public.apply_school_partner('School', 'City', 'Country', 'teacher', 10, true, 'Please partner with us', true)$q$);
select qa.deny('impact: a banned maker cannot save a mentor profile', $q$select public.save_mentor_profile(array['cad'], array['en'], null, 'I can teach CAD to students', true)$q$);
select qa.deny('impact: a banned maker cannot request a mentor', $q$select public.request_mentorship('cad', 'en', 'Help me with Onshape')$q$);
reset role;

select (select id from public.outreach_events where user_id = :'IB') as ev_b,
       (select id from public.outreach_events where user_id = :'IA' and title = 'Workshop 1') as ev_a,
       (select id from public.school_partners where user_id = :'IB') as sc_b,
       (select id from public.school_partners where user_id = :'IA' and school_name = 'School 1') as sc_a,
       (select min(id) from public.mentorship_requests where user_id = :'IA') as mr_a,
       (select min(id) from public.mentorship_requests where user_id = :'IB') as mr_b,
       (select name from public.users where id = :'IA') as name_a \gset
set role authenticated;
select set_config('request.jwt.claim.sub', :'IM', false);
select qa.eq('impact: moderators see the queue', $q$select (public.admin_impact_queue() - 'help_new' - 'milestones_unverified')::text$q$,
  '{"schools_new": 3, "events_pending": 11, "mentorship_new": 4, "mentors_pending": 2}');
select qa.eq('impact: moderators see school emails only with consent', $q$select count(email) || '/' || count(*) from public.admin_school_partners()$q$, '2/3');
select public.verify_outreach_event(:ev_b, 'verified');
select qa.eq('impact: evidence of a banned maker stays hidden', $q$select count(*)::text from public.public_outreach_evidence()$q$, '0');
select public.verify_outreach_event(:ev_a, 'verified');
select qa.eq('impact: verified evidence is public without notes', $q$select string_agg(title || '/' || people_reached || '/' || new_to_first, ',') from public.public_outreach_evidence()$q$, 'Workshop 1/20/5');
select qa.deny('impact: unknown event status is refused', $q$select public.verify_outreach_event(1, 'approved')$q$);
select public.set_school_partner_status(:sc_a, 'approved');
select public.set_school_partner_status(:sc_b, 'approved');
select qa.eq('impact: only approved schools that agreed are listed', $q$select string_agg(school_name, ',') from public.public_school_partners()$q$, 'School 1');
select qa.deny('impact: an unapproved mentor cannot be matched', format($q$select public.set_mentorship_request(%s, 'matched', %L)$q$, :mr_b, :'IA'));
select public.set_mentor_status(:'IA', 'approved');
select qa.eq('impact: approved mentors are public by maker name', $q$select string_agg(maker, ',') from public.public_mentors()$q$, :'name_a');
select qa.deny('impact: a mentor cannot be matched to their own request', format($q$select public.set_mentorship_request(%s, 'matched', %L)$q$, :mr_a, :'IA'));
select public.set_mentorship_request(:mr_b, 'matched', :'IA');
select qa.eq('impact: moderators see the matched mentor', $q$select string_agg(mentor, ',') from public.admin_mentorship_requests() where status = 'matched'$q$, :'name_a');
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', :'IA', false);
select public.save_mentor_profile(array['cad', 'mechanical'], array['en'], 'Almaty', 'I can teach CAD to students', true);
select qa.eq('impact: saving an unchanged profile keeps the approval', $q$select status from public.mentor_profiles$q$, 'approved');
select public.save_mentor_profile(array['cad', 'mechanical'], array['en'], 'Almaty', 'I now also teach strategy to students', true);
select qa.eq('impact: an edited profile goes back to review', $q$select status from public.mentor_profiles$q$, 'pending');
reset role;
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select qa.eq('impact: anon sees verified totals only',
  $q$select (public.impact_stats() ->> 'events_verified') || '/' || (public.impact_stats() ->> 'people_reached') || '/' || (public.impact_stats() ->> 'new_to_first') || '/' || (public.impact_stats() ->> 'schools_approved') || '/' || (public.impact_stats() ->> 'mentorship_matched')$q$,
  '2/60/17/2/1');
reset role;
update public.users set banned = false where id = :'IB';

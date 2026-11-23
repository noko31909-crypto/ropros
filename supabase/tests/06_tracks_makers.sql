-- Attack tests for 0005 (learning tracks, the track XP bonus, public maker pages).
-- Runs after 05_moderation.sql. Every check states the SECURE expectation: a FAIL line is a weakness.
\set ON_ERROR_STOP on
\set TRK 'a6a6a6a6-0000-4000-8000-0000000000a6'
\set MKR 'b7b7b7b7-0000-4000-8000-0000000000b7'
\set BND 'c8c8c8c8-0000-4000-8000-0000000000c8'

-- ---------- fixtures (as the database owner) ----------
insert into auth.users (id, email, raw_user_meta_data) values
  (:'TRK', 'trk@example.com', '{"name":"tara"}'), (:'MKR', 'mkr@example.com', '{"name":"milo"}'),
  (:'BND', 'bnd@example.com', '{"name":"bruno"}');
update public.users set banned = true where id = :'BND';
select name as mkrname from public.users where id = :'MKR' \gset
select name as bndname from public.users where id = :'BND' \gset
select id as obst from public.projects where slug = 'obstacle-avoiding-robot' \gset
select id as line from public.projects where slug = 'line-follower' \gset
select id as plant from public.projects where slug = 'iot-plant-care' \gset
insert into public.learning_tracks (slug, xp_bonus, is_published) values
  ('qa-track-a', 200, true), ('qa-track-b', 100, true), ('qa-track-c', 50, false), ('qa-track-empty', 999, true);
insert into public.learning_track_steps (track_id, position, project_id)
select t.id, v.pos, v.proj from (values ('qa-track-a', 1, :'obst'::uuid), ('qa-track-a', 2, :'line'::uuid),
                                        ('qa-track-b', 1, :'plant'::uuid), ('qa-track-c', 1, :'plant'::uuid)) v(slug, pos, proj)
join public.learning_tracks t on t.slug = v.slug;
insert into public.user_progress (user_id, project_id, status, completed_at) values
  (:'TRK', :'obst', 'completed', now()), (:'TRK', :'line', 'completed', now());
insert into storage.objects (bucket_id, name, owner) values
  ('community', :'MKR' || '/m1.jpg', :'MKR'), ('community', :'MKR' || '/m2.jpg', :'MKR'),
  ('community', :'MKR' || '/m3.jpg', :'MKR');
insert into public.community_posts (user_id, title, status, image_url, hidden) values
  (:'MKR', 'Milo works', 'working', :'MKR' || '/m1.jpg', false),
  (:'MKR', 'Milo debugging', 'debugging', :'MKR' || '/m2.jpg', false),
  (:'MKR', 'Milo hidden', 'working', :'MKR' || '/m3.jpg', true);

-- ---------- anonymous visitor ----------
select set_config('request.jwt.claim.sub', '', false);
set role anon;
select qa.eq('tracks: anon reads published tracks only', $q$select count(*) from public.learning_tracks where slug like 'qa-track-%'$q$, '3');
select qa.eq('tracks: steps of an unpublished track stay hidden', $q$select count(*) from public.learning_track_steps s join public.learning_tracks t on t.id = s.track_id where t.slug = 'qa-track-c'$q$, '0');
select qa.deny('tracks: anon cannot add a track', $q$insert into public.learning_tracks (slug, xp_bonus) values ('qa-evil', 1000)$q$);
select qa.deny('tracks: anon cannot claim a bonus', $q$select * from public.claim_track_bonus('qa-track-a')$q$);
select qa.deny('tracks: anon has no track progress', $q$select * from public.my_track_progress()$q$);
select qa.eq('maker: anon sees a maker page with visible builds only', 'select builds || ''/'' || working from public.maker_profile(' || quote_literal(:'mkrname') || ')', '2/1');
select qa.eq('maker: names are matched in any case', 'select count(*) from public.maker_profile(' || quote_literal(upper(:'mkrname')) || ')', '1');
select qa.eq('maker: a banned maker has no page', 'select count(*) from public.maker_profile(' || quote_literal(:'bndname') || ')', '0');
select qa.eq('maker: malformed names find nothing', $q$select count(*) from public.maker_profile('milo%')$q$, '0');
select qa.eq('maker: the page carries no email', $q$select position('email' in pg_get_function_result('public.maker_profile(text)'::regprocedure))::text$q$, '0');
reset role;

-- ---------- a maker working through tracks (TRK) ----------
set role authenticated;
select set_config('request.jwt.claim.sub', :'TRK', false);
select qa.deny('tracks: cannot add a track', $q$insert into public.learning_tracks (slug, xp_bonus) values ('qa-mine', 1000)$q$);
select qa.deny('tracks: cannot change a bonus', $q$update public.learning_tracks set xp_bonus = 1000 where slug = 'qa-track-a'$q$);
select qa.deny('tracks: cannot add steps', 'insert into public.learning_track_steps (track_id, position, project_id) select id, 9, ' || quote_literal(:'plant') || ' from public.learning_tracks where slug = ''qa-track-a''');
select qa.deny('tracks: cannot write XP directly', 'insert into public.xp_events (user_id, reason, ref_id, amount) values (auth.uid(), ''track'', gen_random_uuid(), 1000)');
select qa.eq('tracks: progress counts finished guides', $q$select total || '/' || done || '/' || claimed from public.my_track_progress() where slug = 'qa-track-a'$q$, '2/2/false');
select qa.eq('tracks: progress lists the finished guides in track order', $q$select array_to_string(done_guides, ',') from public.my_track_progress() where slug = 'qa-track-a'$q$, 'obstacle-avoiding-robot,line-follower');
select qa.eq('tracks: an untouched track lists no finished guides', $q$select done || '/' || cardinality(done_guides) from public.my_track_progress() where slug = 'qa-track-b'$q$, '0/0');
select qa.eq('tracks: an unfinished track pays nothing', $q$select status from public.claim_track_bonus('qa-track-b')$q$, 'incomplete');
select qa.eq('tracks: a finished track pays its bonus', $q$select status from public.claim_track_bonus('qa-track-a')$q$, 'awarded');
select qa.eq('tracks: the bonus lands in XP', 'select xp::text from public.users where id = auth.uid()', '200');
select qa.eq('tracks: a second claim pays nothing', $q$select status || '/' || xp from public.claim_track_bonus('qa-track-a')$q$, 'claimed/200');
select qa.eq('tracks: progress shows the bonus as claimed', $q$select claimed::text from public.my_track_progress() where slug = 'qa-track-a'$q$, 'true');
select qa.deny('tracks: an unpublished track cannot be claimed', $q$select * from public.claim_track_bonus('qa-track-c')$q$);
select qa.deny('tracks: a track with no steps cannot be claimed', $q$select * from public.claim_track_bonus('qa-track-empty')$q$);
select qa.deny('tracks: an unknown track cannot be claimed', $q$select * from public.claim_track_bonus('no-such-track')$q$);
select qa.eq('maker: signed-in makers see maker pages too', 'select count(*) from public.maker_profile(' || quote_literal(:'mkrname') || ')', '1');
reset role;

-- One track bonus a day: finish track b on the same day.
insert into public.user_progress (user_id, project_id, status, completed_at) values (:'TRK', :'plant', 'completed', now());
set role authenticated;
select set_config('request.jwt.claim.sub', :'TRK', false);
select qa.eq('tracks: one track bonus a day', $q$select status || '/' || xp from public.claim_track_bonus('qa-track-b')$q$, 'capped/200');
reset role;
update public.xp_events set created_at = created_at - interval '1 day' where user_id = :'TRK' and reason = 'track';
set role authenticated;
select set_config('request.jwt.claim.sub', :'TRK', false);
select qa.eq('tracks: a capped bonus pays the next day', $q$select status || '/' || xp from public.claim_track_bonus('qa-track-b')$q$, 'awarded/300');
reset role;

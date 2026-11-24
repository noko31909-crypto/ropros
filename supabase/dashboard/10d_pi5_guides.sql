-- ropros learning tracks and maker pages, part d of 5: The two new Raspberry Pi 5 guides as published catalogue rows
-- Paste the whole file into the Supabase SQL editor and run it. Needed for progress, XP, build logs and the Pi 5 track.
-- Safe to run again: existing rows are updated. supabase/seed-guides.sql holds every guide.

insert into public.projects (slug, title, platform, difficulty, components_required, xp_reward, is_published) values
  ('pi5-motion-night-light', 'Raspberry Pi 5 Motion Night Light', 'raspberry_pi', 'beginner', array['Raspberry Pi 5','HC-SR501 PIR motion sensor','LDR light sensor module (LM393)','LED 5 mm (needs series resistor)','Resistor (¼ W)'], 120, true),
  ('pi5-pomodoro-timer', 'Raspberry Pi 5 Pomodoro Timer', 'raspberry_pi', 'beginner', array['Raspberry Pi 5','Tactile push button 6×6 mm','LED 5 mm (needs series resistor)','Resistor (¼ W)','Active buzzer (5 V, beeps on DC)','NPN transistor (2N2222 / BC547)'], 140, true)
on conflict (slug) do update set
  title = excluded.title, platform = excluded.platform, difficulty = excluded.difficulty,
  components_required = excluded.components_required, xp_reward = excluded.xp_reward, is_published = true;

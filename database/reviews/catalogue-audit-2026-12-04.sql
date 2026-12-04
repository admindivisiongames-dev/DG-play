-- Division catalogue audit — reviewed 2026-12-04
-- Safe, metadata-only updates. This file is intentionally NOT auto-applied.
-- Apply only to a disposable/test database first, then verify the catalogue UI.

begin;

-- Highway Traffic: verified FreezeNova credit, genre, description and desktop controls.
update public.games
set
  category = 'Driving',
  description = 'A 3D highway driving game by FreezeNova. Choose a car and route, then drive through changing traffic while aiming for a longer run and a higher score. The game includes several modes, vehicle choices and upgrade options.',
  instructions = 'Choose a vehicle and game mode, then use the keyboard to drive along the highway. Avoid other traffic and use the available boost and handbrake controls when needed.',
  developer_name = 'FreezeNova',
  controls = 'Accelerate: W / Up Arrow
Steer: A / D or Left / Right Arrow
Handbrake: Space
Boost: Left Shift / F',
  tags = array['driving', 'cars', '3d', 'highway', 'single-player']
where id = 'highway-traffic';

-- Davo: replace the incorrectly copied Ragdoll Archers text with verified platform-game details.
update public.games
set
  category = 'Action',
  description = 'Davo is a 2D parkour platform game built around short obstacle courses. Move between platforms, time your jumps and slides, collect coins, and reach the flag at the end of each level.',
  instructions = 'Move through each course and reach the red flag to complete the level. Use jumps to cross gaps and slides to pass through low spaces. Collect coins along the way.',
  developer_name = 'Not confirmed',
  controls = 'Move: A / D or Left / Right Arrow
Jump: W / Up Arrow
Slide: S / Down Arrow',
  tags = array['platformer', 'parkour', '2d', 'arcade', 'single-player']
where id = 'davo';

-- Fill genuinely missing tags for existing non-combat games.
update public.games
set tags = array['platformer', 'rhythm', 'arcade', 'single-player']
where id = 'geometry-dash'
  and coalesce(cardinality(tags), 0) = 0;

update public.games
set tags = array['arcade', 'skill', 'reflex', 'single-player']
where id = 'space-waves'
  and coalesce(cardinality(tags), 0) = 0;

update public.games
set tags = array['sports', 'skateboarding', '3d', 'simulation']
where id = 'skate-3'
  and coalesce(cardinality(tags), 0) = 0;

commit;

-- Deliberately left unchanged:
-- * Entries whose actual game identity/source could not be confidently verified.
-- * Any title for which we do not have an authorised, stable embed URL.
-- * Existing published status and featured/popular/recommended flags.

-- Seed data — dog categories only. No products/offers until editorial content exists.

insert into public.categories (slug, name, description, species, sort_order) values
  ('training', 'Training', 'Clickers, treat pouches, long lines and reward-based training gear.', 'dog', 1),
  ('toys-enrichment', 'Toys & Enrichment', 'Puzzle toys, durable chews and fetch equipment for mental and physical exercise.', 'dog', 2),
  ('grooming', 'Grooming', 'Brushes, shampoos and coat-care essentials for every coat type.', 'dog', 3),
  ('feeding', 'Feeding', 'Bowls, slow feeders, hydration and mealtime accessories.', 'dog', 4),
  ('walking-travel', 'Walking & Travel', 'Harnesses, leashes, carriers and travel gear for every adventure.', 'dog', 5),
  ('smart-tech', 'Smart Tech', 'Trackers, cameras and connected devices for modern dog care.', 'dog', 6),
  ('beds-comfort', 'Beds & Comfort', 'Orthopedic beds, crates and cozy resting spots.', 'dog', 7)
on conflict (slug) do nothing;

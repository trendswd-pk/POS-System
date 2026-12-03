-- =====================================================
-- Seed shuttle / badminton categories for Items dropdown
-- Run in Supabase SQL Editor (safe to re-run)
-- =====================================================

INSERT INTO public.categories (name, description, created_at, updated_at)
VALUES
  ('Feather Shuttles', 'Natural feather shuttlecocks', NOW(), NOW()),
  ('Nylon Shuttles', 'Plastic/nylon shuttlecocks', NOW(), NOW()),
  ('Tournament Shuttles', 'Match / tournament grade shuttles', NOW(), NOW()),
  ('Practice Shuttles', 'Training and practice shuttles', NOW(), NOW()),
  ('Yonex Shuttles', 'Yonex brand shuttlecocks', NOW(), NOW()),
  ('Li-Ning Shuttles', 'Li-Ning brand shuttlecocks', NOW(), NOW()),
  ('Victor Shuttles', 'Victor brand shuttlecocks', NOW(), NOW()),
  ('RSL Shuttles', 'RSL brand shuttlecocks', NOW(), NOW()),
  ('Aeroplane Shuttles', 'Aeroplane brand shuttlecocks', NOW(), NOW()),
  ('Grade A Shuttles', 'Premium grade A shuttles', NOW(), NOW()),
  ('Grade B Shuttles', 'Standard grade B shuttles', NOW(), NOW()),
  ('Shuttles', 'General shuttlecocks', NOW(), NOW()),
  ('Rackets', 'Badminton rackets', NOW(), NOW()),
  ('Strings', 'Racket strings', NOW(), NOW()),
  ('Grips', 'Racket grips and overgrips', NOW(), NOW())
ON CONFLICT (name) DO UPDATE
SET
  description = EXCLUDED.description,
  updated_at = NOW();

SELECT id, name, description
FROM public.categories
ORDER BY name;

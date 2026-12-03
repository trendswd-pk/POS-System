-- =====================================================
-- Categories table (run once in Supabase SQL Editor)
-- For existing projects that already ran setup-database.sql
-- =====================================================

CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  description TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_categories_name ON public.categories(name);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.categories
TO anon, authenticated, service_role;

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS allow_all_categories ON public.categories;
CREATE POLICY allow_all_categories ON public.categories
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- Optional: seed categories already used on items
INSERT INTO public.categories (name, description, created_at, updated_at)
SELECT DISTINCT TRIM(category), '', NOW(), NOW()
FROM public.items
WHERE category IS NOT NULL AND TRIM(category) <> ''
ON CONFLICT (name) DO NOTHING;

SELECT id, name, description, created_at FROM public.categories ORDER BY name;

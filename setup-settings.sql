-- =====================================================
-- App Settings table (run once in Supabase SQL Editor)
-- For existing projects that already ran setup-database.sql
-- =====================================================

CREATE TABLE IF NOT EXISTS public.app_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  brand_name TEXT NOT NULL DEFAULT 'POS System',
  tagline TEXT DEFAULT '',
  address TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  email TEXT DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.app_settings
TO anon, authenticated, service_role;

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS allow_all_app_settings ON public.app_settings;
CREATE POLICY allow_all_app_settings ON public.app_settings
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

INSERT INTO public.app_settings (id, brand_name, tagline, address, phone, email, updated_at)
VALUES ('default', 'POS System', '', '', '', '', NOW())
ON CONFLICT (id) DO NOTHING;

SELECT * FROM public.app_settings WHERE id = 'default';

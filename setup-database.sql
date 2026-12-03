-- =====================================================
-- POS System - Complete Database Setup (Supabase 2025+)
-- =====================================================
-- Run this ONLY inside Supabase Dashboard → SQL Editor.
-- Do NOT run it via psql / connection string unless you
-- have the correct database password.
--
-- Instructions:
-- 1. Open https://supabase.com/dashboard → your project
-- 2. Wait until project status is ACTIVE / healthy
--    (new projects can take 1–2 minutes)
-- 3. Go to SQL Editor → New query
-- 4. Paste this ENTIRE file
-- 5. Click Run
--
-- If you see:
--   FATAL: 28P01 password authentication failed for user "postgres"
-- That is a PROJECT CONNECTION issue, not an SQL syntax issue.
-- Fix:
--   A) Wait 1–2 min if the project was just created, refresh, retry
--   B) Project Settings → Database → Reset database password
--      then refresh the dashboard and run this script again
--   C) Or use SQL Editor in the same browser session after
--      opening Database → Tables once (forces reconnect)
-- =====================================================

-- pgcrypto: needed for crypt()/gen_salt() password hashing only.
-- Prefer the Supabase "extensions" schema; IF NOT EXISTS will no-op if
-- pgcrypto is already installed in another schema (e.g. public).
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- =====================================================
-- CREATE TABLES
-- UUID defaults use pg_catalog.gen_random_uuid() — built into Postgres 13+
-- (current Supabase). This does NOT depend on pgcrypto or search_path.
-- =====================================================

-- Items Table
CREATE TABLE IF NOT EXISTS public.items (
  id UUID PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category TEXT DEFAULT '',
  purchase_price DECIMAL(10, 2) NOT NULL DEFAULT 0,
  sale_price DECIMAL(10, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Stock Purchases Table
CREATE TABLE IF NOT EXISTS public.stock_purchases (
  id UUID PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  invoice_number TEXT UNIQUE NOT NULL,
  supplier_name TEXT NOT NULL,
  date DATE NOT NULL,
  narration TEXT,
  items JSONB NOT NULL,
  total_amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Stock Returns Table
CREATE TABLE IF NOT EXISTS public.stock_returns (
  id UUID PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  return_number TEXT UNIQUE NOT NULL,
  supplier_name TEXT NOT NULL,
  date DATE NOT NULL,
  narration TEXT,
  items JSONB NOT NULL,
  total_amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Sales Table
CREATE TABLE IF NOT EXISTS public.sales (
  id UUID PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  invoice_number TEXT UNIQUE NOT NULL,
  customer_name TEXT NOT NULL,
  date DATE NOT NULL,
  narration TEXT,
  items JSONB NOT NULL,
  total_amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Sale Returns Table
CREATE TABLE IF NOT EXISTS public.sale_returns (
  id UUID PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  return_number TEXT UNIQUE NOT NULL,
  customer_name TEXT NOT NULL,
  date DATE NOT NULL,
  narration TEXT,
  items JSONB NOT NULL,
  total_amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Users Table (app uses custom auth via anon key — not Supabase Auth)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  full_name TEXT NOT NULL,
  permissions JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- App Settings (brand name, contact info)
CREATE TABLE IF NOT EXISTS public.app_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  brand_name TEXT NOT NULL DEFAULT 'POS System',
  tagline TEXT DEFAULT '',
  address TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  email TEXT DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Categories
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  description TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================================================
-- INDEXES
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_items_code ON public.items(code);
CREATE INDEX IF NOT EXISTS idx_stock_purchases_invoice ON public.stock_purchases(invoice_number);
CREATE INDEX IF NOT EXISTS idx_stock_returns_return_number ON public.stock_returns(return_number);
CREATE INDEX IF NOT EXISTS idx_sales_invoice ON public.sales(invoice_number);
CREATE INDEX IF NOT EXISTS idx_sale_returns_return_number ON public.sale_returns(return_number);
CREATE INDEX IF NOT EXISTS idx_users_username ON public.users(username);
CREATE INDEX IF NOT EXISTS idx_categories_name ON public.categories(name);

-- =====================================================
-- ENSURE CATEGORY COLUMN (existing DBs)
-- =====================================================

ALTER TABLE public.items
  ADD COLUMN IF NOT EXISTS category TEXT DEFAULT '';

UPDATE public.items
SET category = ''
WHERE category IS NULL;

-- =====================================================
-- GRANTS (required on newer Supabase projects)
-- App talks to PostgREST with the anon / publishable key
-- =====================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.items,
  public.stock_purchases,
  public.stock_returns,
  public.sales,
  public.sale_returns,
  public.users,
  public.app_settings,
  public.categories
TO anon, authenticated, service_role;

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_returns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_returns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

-- Drop old permissive policies if re-running this script
DROP POLICY IF EXISTS allow_all_users ON public.users;
DROP POLICY IF EXISTS allow_all_items ON public.items;
DROP POLICY IF EXISTS allow_all_stock_purchases ON public.stock_purchases;
DROP POLICY IF EXISTS allow_all_stock_returns ON public.stock_returns;
DROP POLICY IF EXISTS allow_all_sales ON public.sales;
DROP POLICY IF EXISTS allow_all_sale_returns ON public.sale_returns;
DROP POLICY IF EXISTS allow_all_app_settings ON public.app_settings;
DROP POLICY IF EXISTS allow_all_categories ON public.categories;

-- Policies: allow anon + authenticated (custom app login uses anon key)
CREATE POLICY allow_all_users ON public.users
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY allow_all_items ON public.items
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY allow_all_stock_purchases ON public.stock_purchases
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY allow_all_stock_returns ON public.stock_returns
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY allow_all_sales ON public.sales
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY allow_all_sale_returns ON public.sale_returns
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY allow_all_app_settings ON public.app_settings
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY allow_all_categories ON public.categories
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

INSERT INTO public.app_settings (id, brand_name, tagline, address, phone, email, updated_at)
VALUES ('default', 'POS System', '', '', '', '', NOW())
ON CONFLICT (id) DO NOTHING;

-- =====================================================
-- DEFAULT ADMIN USER
-- Username: admin
-- Password: admin123  ← change after first login
-- =====================================================

INSERT INTO public.users (username, password, full_name, permissions, created_at, updated_at)
VALUES (
  'admin',
  'admin123',
  'Administrator',
  '{
    "items": true,
    "stockPurchase": true,
    "stockReturn": true,
    "sale": true,
    "saleReturn": true,
    "closingStock": true,
    "users": true
  }'::jsonb,
  NOW(),
  NOW()
)
ON CONFLICT (username) DO NOTHING;

-- =====================================================
-- HASH PLAIN-TEXT PASSWORDS (bcrypt via pgcrypto)
-- =====================================================
-- search_path covers both common install locations:
--   extensions (Supabase default) and public (older installs).
-- Local to this DO block only (third arg = true).

DO $$
DECLARE
  user_record RECORD;
  hashed_pwd TEXT;
BEGIN
  PERFORM set_config('search_path', 'extensions, public, pg_catalog', true);

  FOR user_record IN
    SELECT id, username, password
    FROM public.users
    WHERE password NOT LIKE '$2a$%'
      AND password NOT LIKE '$2b$%'
  LOOP
    hashed_pwd := crypt(user_record.password, gen_salt('bf', 10));

    UPDATE public.users
    SET password = hashed_pwd,
        updated_at = NOW()
    WHERE id = user_record.id;

    RAISE NOTICE 'Hashed password for user: %', user_record.username;
  END LOOP;

  RAISE NOTICE 'Password hashing completed!';
END $$;

-- =====================================================
-- VERIFICATION
-- =====================================================

SELECT
  tablename,
  rowsecurity AS rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN (
    'users', 'items', 'stock_purchases',
    'stock_returns', 'sales', 'sale_returns'
  )
ORDER BY tablename;

SELECT id, username, full_name, permissions, created_at
FROM public.users
WHERE username = 'admin';

SELECT
  id,
  username,
  full_name,
  CASE
    WHEN password LIKE '$2a$%' OR password LIKE '$2b$%' THEN 'Hashed OK'
    ELSE 'Plain Text - re-run hash block'
  END AS password_status,
  updated_at
FROM public.users
ORDER BY updated_at DESC;

-- =====================================================
-- SETUP COMPLETE
-- =====================================================
-- Next steps:
-- 1. Project Settings → API
--    Copy Project URL + anon / publishable key
-- 2. Create .env.local in the app root:
--      VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
--      VITE_SUPABASE_ANON_KEY=your_anon_or_publishable_key
-- 3. npm install && npm run dev
-- 4. Login: admin / admin123  → change password immediately
-- =====================================================

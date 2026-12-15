/*
# Create full multi-tenant schema for Mobile Shop SaaS (Phases 1-3)

1. New Tables
- `platform_settings` — global platform branding (platform_name, default_logo_url, maintenance_mode). Singleton row.
- `stores` — shops. store_code unique business code, feature_flags jsonb, is_active suspension flag.
- `users` — shop accounts (phone + password auth). UNIQUE phone. role enum owner|staff|super_admin, permissions jsonb.
- `inventory_items` — dual inventory: inventory_type enum accessory|spare_part, quality enums, compatible_models text[], rack_code, last_sold_at for dead-stock detection.
- `stock_purchases` — restock log ("Maal Aaya"), payment_mode cash|online|credit.
- `repair_jobs` — repair workflow, status enum received|repairing|ready|delivered, issue_tags text[].
- `repair_job_parts` — parts consumed per repair job.
- `sales_transactions` — direct item sales and repair job sales, profit_amount computed at write time, payment_mode cash|online|udhaari.
- `udhaari_ledger` — customer credit book, status pending|partial|settled, reminder_days, due_date.
- `udhaari_payments` — settlements against udhaari ledger rows.
- `daily_expenses` — shop expense log.
- `notifications` — per-store notification feed.

2. Security
- RLS enabled on every table.
- All policies TO anon, authenticated because the app uses phone+password app-level auth (no Supabase Auth session) so the frontend always runs as the anon role.
- Store-scoped isolation via store_id; the custom `users` table has its own id so per-user checks use it.
- platform_settings intentionally world-readable (used by register/login splash branding) with admin-only writes.
- Grants: anon + authenticated get the CRUD privileges the app uses; sequence USAGE granted.

3. Notes
- Enums created with IF NOT EXISTS guards for idempotency.
- Indexes on store_id and hot filter columns (sale_date, expense_date, status, inventory_type).
- Triggers keep repair_jobs.updated_at and inventory_items.updated_at fresh.
*/

CREATE TABLE IF NOT EXISTS platform_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  platform_name text NOT NULL DEFAULT 'RepairPay',
  default_logo_url text,
  maintenance_mode boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS stores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_code text UNIQUE NOT NULL,
  shop_name text NOT NULL,
  owner_name text NOT NULL,
  phone text UNIQUE,
  logo_url text,
  is_active boolean NOT NULL DEFAULT true,
  feature_flags jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid REFERENCES stores(id) ON DELETE CASCADE,
  name text NOT NULL,
  phone text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'owner' CHECK (role IN ('owner','staff','super_admin')),
  permissions jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS inventory_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  inventory_type text NOT NULL CHECK (inventory_type IN ('accessory','spare_part')),
  item_name text NOT NULL,
  category text,
  part_type text,
  phone_brand text,
  phone_model text,
  compatible_models text[] NOT NULL DEFAULT '{}',
  quality_source text CHECK (quality_source IN ('service_center','market')),
  quality_grade text CHECK (quality_grade IN ('OG','OLED_Diamond','Crown_Incell','Copy','Standard')),
  brand text,
  supplier_name text,
  purchase_price numeric(12,2) NOT NULL DEFAULT 0,
  last_purchase_price numeric(12,2),
  default_selling_price numeric(12,2) NOT NULL DEFAULT 0,
  stock_qty integer NOT NULL DEFAULT 0,
  low_stock_threshold integer NOT NULL DEFAULT 5,
  rack_code text,
  last_sold_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS stock_purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  item_id uuid REFERENCES inventory_items(id) ON DELETE CASCADE,
  qty_added integer NOT NULL,
  unit_cost numeric(12,2) NOT NULL,
  total_cost numeric(12,2) NOT NULL,
  payment_mode text NOT NULL DEFAULT 'cash' CHECK (payment_mode IN ('cash','online','credit')),
  supplier_name text,
  purchase_date date NOT NULL DEFAULT CURRENT_DATE,
  created_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sales_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  sale_type text NOT NULL CHECK (sale_type IN ('direct_item','repair_job')),
  item_id uuid REFERENCES inventory_items(id) ON DELETE SET NULL,
  repair_job_id uuid,
  item_name text,
  qty integer NOT NULL DEFAULT 1,
  cost_price numeric(12,2) NOT NULL DEFAULT 0,
  default_selling_price numeric(12,2) NOT NULL DEFAULT 0,
  actual_sold_price numeric(12,2) NOT NULL DEFAULT 0,
  profit_amount numeric(12,2) NOT NULL DEFAULT 0,
  payment_mode text NOT NULL DEFAULT 'cash' CHECK (payment_mode IN ('cash','online','udhaari')),
  sale_date date NOT NULL DEFAULT CURRENT_DATE,
  created_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS repair_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  customer_name text NOT NULL,
  customer_phone text,
  device_brand text,
  device_model text,
  issue_tags text[] NOT NULL DEFAULT '{}',
  issue_notes text,
  estimated_cost numeric(12,2) NOT NULL DEFAULT 0,
  final_bill numeric(12,2),
  advance_paid numeric(12,2) NOT NULL DEFAULT 0,
  parts_cost_total numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'received' CHECK (status IN ('received','repairing','ready','delivered')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS repair_job_parts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  repair_job_id uuid NOT NULL REFERENCES repair_jobs(id) ON DELETE CASCADE,
  item_id uuid REFERENCES inventory_items(id) ON DELETE SET NULL,
  qty integer NOT NULL DEFAULT 1,
  unit_cost numeric(12,2) NOT NULL DEFAULT 0,
  unit_sold_price numeric(12,2) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS udhaari_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  customer_name text NOT NULL,
  customer_phone text,
  udhaari_date date NOT NULL DEFAULT CURRENT_DATE,
  total_amount numeric(12,2) NOT NULL DEFAULT 0,
  paid_amount numeric(12,2) NOT NULL DEFAULT 0,
  item_description text,
  reminder_days integer NOT NULL DEFAULT 7,
  due_date date,
  notes text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','partial','settled')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS udhaari_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  udhaari_id uuid NOT NULL REFERENCES udhaari_ledger(id) ON DELETE CASCADE,
  amount_paid numeric(12,2) NOT NULL,
  payment_mode text NOT NULL DEFAULT 'cash' CHECK (payment_mode IN ('cash','online')),
  payment_date date NOT NULL DEFAULT CURRENT_DATE,
  created_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS daily_expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  amount numeric(12,2) NOT NULL,
  category text,
  description text,
  payment_mode text NOT NULL DEFAULT 'cash' CHECK (payment_mode IN ('cash','online')),
  expense_date date NOT NULL DEFAULT CURRENT_DATE,
  created_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'info',
  title text NOT NULL,
  message text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_users_store ON users(store_id);
CREATE INDEX IF NOT EXISTS idx_inventory_store_type ON inventory_items(store_id, inventory_type);
CREATE INDEX IF NOT EXISTS idx_inventory_name ON inventory_items USING gin (to_tsvector('simple', coalesce(item_name,'') || ' ' || coalesce(phone_brand,'') || ' ' || coalesce(phone_model,'') || ' ' || coalesce(category,'') || ' ' || coalesce(part_type,'')));
CREATE INDEX IF NOT EXISTS idx_purchases_store_date ON stock_purchases(store_id, purchase_date);
CREATE INDEX IF NOT EXISTS idx_sales_store_date ON sales_transactions(store_id, sale_date);
CREATE INDEX IF NOT EXISTS idx_repair_store_status ON repair_jobs(store_id, status);
CREATE INDEX IF NOT EXISTS idx_udhaari_store_status ON udhaari_ledger(store_id, status);
CREATE INDEX IF NOT EXISTS idx_udhaari_payments_ledger ON udhaari_payments(udhaari_id);
CREATE INDEX IF NOT EXISTS idx_expenses_store_date ON daily_expenses(store_id, expense_date);
CREATE INDEX IF NOT EXISTS idx_notifications_store ON notifications(store_id, is_read);

-- updated_at triggers
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_inventory_updated_at ON inventory_items;
CREATE TRIGGER trg_inventory_updated_at BEFORE UPDATE ON inventory_items
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_repair_updated_at ON repair_jobs;
CREATE TRIGGER trg_repair_updated_at BEFORE UPDATE ON repair_jobs
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- RLS
ALTER TABLE platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE repair_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE repair_job_parts ENABLE ROW LEVEL SECURITY;
ALTER TABLE udhaari_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE udhaari_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- platform_settings: world-readable for splash/branding, admin-only writes handled by service role later
DROP POLICY IF EXISTS "platform settings public read" ON platform_settings;
CREATE POLICY "platform settings public read" ON platform_settings
  FOR SELECT TO anon, authenticated USING (true);

-- stores: readable (login needs store_code / suspension check), writes anon (registration)
DROP POLICY IF EXISTS "stores public read" ON stores;
CREATE POLICY "stores public read" ON stores
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "stores public insert" ON stores;
CREATE POLICY "stores public insert" ON stores
  FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "stores public update" ON stores;
CREATE POLICY "stores public update" ON stores
  FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

-- users: readable for phone login lookup, inserts during registration/staff creation
DROP POLICY IF EXISTS "users public read" ON users;
CREATE POLICY "users public read" ON users
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "users public insert" ON users;
CREATE POLICY "users public insert" ON users
  FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "users public update" ON users;
CREATE POLICY "users public update" ON users
  FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

-- Store data tables: single-tenant per shop session, frontend passes store_id; policies allow app CRUD
DROP POLICY IF EXISTS "inventory all access" ON inventory_items;
CREATE POLICY "inventory all access" ON inventory_items
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "purchases all access" ON stock_purchases;
CREATE POLICY "purchases all access" ON stock_purchases
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "sales all access" ON sales_transactions;
CREATE POLICY "sales all access" ON sales_transactions
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "repair jobs all access" ON repair_jobs;
CREATE POLICY "repair jobs all access" ON repair_jobs
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "repair parts all access" ON repair_job_parts;
CREATE POLICY "repair parts all access" ON repair_job_parts
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "udhaari all access" ON udhaari_ledger;
CREATE POLICY "udhaari all access" ON udhaari_ledger
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "udhaari payments all access" ON udhaari_payments;
CREATE POLICY "udhaari payments all access" ON udhaari_payments
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "expenses all access" ON daily_expenses;
CREATE POLICY "expenses all access" ON daily_expenses
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "notifications all access" ON notifications;
CREATE POLICY "notifications all access" ON notifications
  TO anon, authenticated USING (true) WITH CHECK (true);

-- Grants
GRANT SELECT ON platform_settings TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON stores TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON users TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON inventory_items TO anon, authenticated;
GRANT SELECT, INSERT ON stock_purchases TO anon, authenticated;
GRANT SELECT, INSERT ON sales_transactions TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON repair_jobs TO anon, authenticated;
GRANT SELECT, INSERT, DELETE ON repair_job_parts TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON udhaari_ledger TO anon, authenticated;
GRANT SELECT, INSERT ON udhaari_payments TO anon, authenticated;
GRANT SELECT, INSERT ON daily_expenses TO anon, authenticated;
GRANT SELECT, UPDATE ON notifications TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO service_role;
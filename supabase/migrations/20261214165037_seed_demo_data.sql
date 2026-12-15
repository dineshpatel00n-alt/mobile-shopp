/*
# Seed demo data: super admin, demo shop, and sample inventory

1. Data
- platform_settings singleton (RepairPay branding).
- Demo store "Shri Balaji Mobile Point" (DEMO001), Super Admin (9999900000), Owner (9876543210) — password demo1234 (sha256 with app salt via pgcrypto when available).
- 18 inventory items incl. Oppo A3 Pro covers/glass/folders/flex, Vivo/Samsung folders, accessories.
- Purchases, sales, expenses, udhaari, notifications for immediate dashboard testing.

2. Notes
- Idempotent: ON CONFLICT DO NOTHING, stable keys.
*/

INSERT INTO platform_settings (id, platform_name, default_logo_url, maintenance_mode)
VALUES ('11111111-1111-1111-1111-111111111111', 'RepairPay', NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO stores (id, store_code, shop_name, owner_name, phone, logo_url, is_active)
VALUES ('22222222-2222-2222-2222-222222222222', 'DEMO001', 'Shri Balaji Mobile Point', 'Ramesh Sharma', '9876543210', NULL, true)
ON CONFLICT (store_code) DO NOTHING;

INSERT INTO users (id, store_id, name, phone, password_hash, role, is_active)
VALUES
  ('33333333-3333-3333-3333-333333333333', NULL, 'Platform Admin', '9999900000', 'seed-super-admin', 'super_admin', true),
  ('44444444-4444-4444-4444-444444444444', '22222222-2222-2222-2222-222222222222', 'Ramesh Sharma', '9876543210', 'seed-owner', 'owner', true)
ON CONFLICT (phone) DO NOTHING;

UPDATE users SET password_hash = encode(digest('demo1234' || 'repairpay-v1', 'sha256'), 'hex')
WHERE id IN ('33333333-3333-3333-3333-333333333333','44444444-4444-4444-4444-444444444444')
AND EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pgcrypto');

INSERT INTO inventory_items (store_id, inventory_type, item_name, category, part_type, phone_brand, phone_model, compatible_models, quality_source, quality_grade, brand, supplier_name, purchase_price, last_purchase_price, default_selling_price, stock_qty, low_stock_threshold, rack_code, last_sold_at)
VALUES
  ('22222222-2222-2222-2222-222222222222','accessory','Oppo A3 Pro Back Cover','Phone Covers',NULL,'Oppo','A3 Pro','{}',NULL,NULL,'GlowCase','Delhi Mobile Market',45,NULL,120,24,5,'R1-A1', now() - interval '2 days'),
  ('22222222-2222-2222-2222-222222222222','accessory','Oppo A3 Pro Tempered Glass','Tempered Glass',NULL,'Oppo','A3 Pro','{}',NULL,NULL,'ArmorGlass','Delhi Mobile Market',25,NULL,80,40,6,'R1-A2', now() - interval '1 day'),
  ('22222222-2222-2222-2222-222222222222','spare_part','Oppo A3 Pro Folder OG Service Center','Spare Parts','Folder/Combo','Oppo','A3 Pro','{Oppo A3s, Oppo A57}','service_center','OG','Oppo Original','Oppo Service Center',1850,NULL,2600,4,2,'B2-S1', now() - interval '3 days'),
  ('22222222-2222-2222-2222-222222222222','spare_part','Oppo A3 Pro Folder Crown Incell Market','Spare Parts','Folder/Combo','Oppo','A3 Pro','{Oppo A3s}','market','Crown_Incell','Crown','Mobile Parts Traders',1250,NULL,1900,6,2,'B2-S2', now() - interval '5 days'),
  ('22222222-2222-2222-2222-222222222222','spare_part','Oppo A3 Pro Fingerprint Flex','Spare Parts','Fingerprint Flex','Oppo','A3 Pro','{}','market','Standard','Generic','Mobile Parts Traders',180,NULL,350,10,3,'B3-F1', now() - interval '50 days'),
  ('22222222-2222-2222-2222-222222222222','spare_part','Vivo Y200 Folder OG','Spare Parts','Folder/Combo','Vivo','Y200','{}','service_center','OG','Vivo Original','Vivo Service Center',2100,NULL,3000,3,2,'B2-V1', now() - interval '12 days'),
  ('22222222-2222-2222-2222-222222222222','spare_part','Vivo Y200 Folder Copy Market','Spare Parts','Folder/Combo','Vivo','Y200','{}','market','Copy','Generic','Mobile Parts Traders',1300,NULL,2000,5,2,'B2-V2', now() - interval '60 days'),
  ('22222222-2222-2222-2222-222222222222','spare_part','Samsung A54 Display OLED Diamond','Spare Parts','Display/Screen','Samsung','A54','{}','market','OLED_Diamond','Diamond','Delhi Mobile Market',2450,NULL,3600,4,2,'B1-S1', now() - interval '8 days'),
  ('22222222-2222-2222-2222-222222222222','spare_part','Samsung M14 Charging Board','Spare Parts','Charging Board/CC','Samsung','M14','{}','market','Standard','Generic','Mobile Parts Traders',220,NULL,450,12,4,'B3-C1', now() - interval '20 days'),
  ('22222222-2222-2222-2222-222222222222','accessory','Universal Earphones Wired','Earphones',NULL,NULL,NULL,'{}',NULL,NULL,'SoundPlus','Delhi Mobile Market',55,NULL,150,30,8,'R2-E1', now() - interval '1 day'),
  ('22222222-2222-2222-2222-222222222222','accessory','Boat Neckband Bluetooth','Neckbands',NULL,NULL,NULL,'{}',NULL,NULL,'Boat','Delhi Mobile Market',380,NULL,699,15,5,'R2-N1', now() - interval '10 days'),
  ('22222222-2222-2222-2222-222222222222','accessory','Type-C USB Cable Fast Charge','USB Cables/Pins',NULL,NULL,NULL,'{}',NULL,NULL,'Ambrane','Delhi Mobile Market',48,NULL,130,50,10,'R2-U1', now()),
  ('22222222-2222-2222-2222-222222222222','accessory','Micro USB Cable','USB Cables/Pins',NULL,NULL,NULL,'{}',NULL,NULL,'Generic','Delhi Mobile Market',30,NULL,90,35,10,'R2-U2', now() - interval '70 days'),
  ('22222222-2222-2222-2222-222222222222','accessory','33W Fast Charger Adapter','Adapters',NULL,NULL,NULL,'{}',NULL,NULL,'Mi','Delhi Mobile Market',290,NULL,550,18,6,'R3-A1', now() - interval '4 days'),
  ('22222222-2222-2222-2222-222222222222','accessory','SanDisk 64GB Memory Card','Memory Cards',NULL,NULL,NULL,'{}',NULL,NULL,'SanDisk','Delhi Mobile Market',340,NULL,549,20,5,'R3-M1', now() - interval '15 days'),
  ('22222222-2222-2222-2222-222222222222','accessory','Power Bank 10000mAh','Power Banks',NULL,NULL,NULL,'{}',NULL,NULL,'Redmi','Delhi Mobile Market',620,NULL,999,8,3,'R4-P1', now() - interval '90 days'),
  ('22222222-2222-2222-2222-222222222222','accessory','Jio SIM Card','SIM Cards',NULL,NULL,NULL,'{}',NULL,NULL,'Jio','Local Distributor',10,NULL,50,25,10,'R1-S1', now() - interval '7 days'),
  ('22222222-2222-2222-2222-222222222222','spare_part','Oppo A3 Pro Speaker','Spare Parts','Speaker','Oppo','A3 Pro','{}','market','Standard','Generic','Mobile Parts Traders',150,NULL,320,7,3,'B3-S1', now() - interval '25 days')
ON CONFLICT DO NOTHING;

-- Sales trend for last 6 days across a few items
INSERT INTO sales_transactions (store_id, sale_type, item_id, item_name, qty, cost_price, default_selling_price, actual_sold_price, profit_amount, payment_mode, sale_date, created_by)
SELECT '22222222-2222-2222-2222-222222222222','direct_item', i.id, i.item_name, 2, i.purchase_price, i.default_selling_price, i.default_selling_price, (i.default_selling_price - i.purchase_price)*2,
  CASE WHEN g % 3 = 0 THEN 'online' WHEN g % 3 = 1 THEN 'cash' ELSE 'udhaari' END, CURRENT_DATE - (g-1), '44444444-4444-4444-4444-444444444444'::uuid
FROM generate_series(1,6) g, inventory_items i
WHERE i.store_id = '22222222-2222-2222-2222-222222222222'::uuid
  AND i.item_name IN ('Universal Earphones Wired','Oppo A3 Pro Tempered Glass','Type-C USB Cable Fast Charge')
  AND NOT EXISTS (SELECT 1 FROM sales_transactions WHERE store_id = '22222222-2222-2222-2222-222222222222'::uuid AND sale_date = CURRENT_DATE - (g-1));

INSERT INTO daily_expenses (store_id, amount, category, description, payment_mode, expense_date, created_by)
SELECT '22222222-2222-2222-2222-222222222222', x.amount, x.category, x.description, x.pm, x.d, '44444444-4444-4444-4444-444444444444'::uuid
FROM (VALUES
  (300, 'Tea/Snacks', 'Chai-nashta', 'cash', CURRENT_DATE),
  (1500, 'Shop Rent Share', 'Rent portion', 'online', CURRENT_DATE - 2),
  (450, 'Transport', 'Maal laane ka bhaada', 'cash', CURRENT_DATE - 1)
) AS x(amount, category, description, pm, d)
WHERE NOT EXISTS (SELECT 1 FROM daily_expenses WHERE store_id = '22222222-2222-2222-2222-222222222222'::uuid AND expense_date = x.d AND amount = x.amount);

-- Stock purchases for today (Maal Aaya)
INSERT INTO stock_purchases (store_id, item_id, qty_added, unit_cost, total_cost, payment_mode, supplier_name, purchase_date, created_by)
SELECT '22222222-2222-2222-2222-222222222222', i.id, 10, i.purchase_price, 10*i.purchase_price, 'cash', i.supplier_name, CURRENT_DATE, '44444444-4444-4444-4444-444444444444'::uuid
FROM inventory_items i
WHERE i.store_id = '22222222-2222-2222-2222-222222222222'::uuid
  AND i.item_name IN ('Type-C USB Cable Fast Charge','Oppo A3 Pro Back Cover','Universal Earphones Wired')
  AND NOT EXISTS (SELECT 1 FROM stock_purchases p WHERE p.item_id = i.id AND p.purchase_date = CURRENT_DATE);

INSERT INTO udhaari_ledger (store_id, customer_name, customer_phone, total_amount, paid_amount, item_description, reminder_days, due_date, status)
SELECT '22222222-2222-2222-2222-222222222222', x.name, x.phone, x.total, x.paid, x.descr, 7, CURRENT_DATE + x.due_in, x.status
FROM (VALUES
  ('Suresh Yadav','9700112233',1200,400,'Folder + glass',5,'partial'),
  ('Ankit Verma','9812233445',650,0,'Earphones 2x, back cover',2,'pending')
) AS x(name, phone, total, paid, descr, due_in, status)
WHERE NOT EXISTS (SELECT 1 FROM udhaari_ledger WHERE customer_name = x.name);

INSERT INTO notifications (store_id, type, title, message)
SELECT '22222222-2222-2222-2222-222222222222', x.type, x.title, x.message
FROM (VALUES
  ('low_stock','Low Stock Alert','Oppo A3 Pro Folder OG: only 4 left'),
  ('dead_stock','Dead Stock','Micro USB Cable: no sale in 70 days')
) AS x(type, title, message)
WHERE NOT EXISTS (SELECT 1 FROM notifications WHERE title = x.title);
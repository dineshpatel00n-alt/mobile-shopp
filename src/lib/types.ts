export type UserRole = 'owner' | 'staff' | 'super_admin';
export type InventoryType = 'accessory' | 'spare_part';
export type QualitySource = 'service_center' | 'market';
export type QualityGrade = 'OG' | 'OLED_Diamond' | 'Crown_Incell' | 'Copy' | 'Standard';
export type PaymentMode = 'cash' | 'online' | 'udhaari';
export type ExpensePaymentMode = 'cash' | 'online';
export type SaleType = 'direct_item' | 'repair_job';
export type RepairStatus = 'received' | 'repairing' | 'ready' | 'delivered';
export type UdhaariStatus = 'pending' | 'partial' | 'settled';

export interface Store {
  id: string;
  store_code: string;
  shop_name: string;
  owner_name: string;
  phone: string | null;
  logo_url: string | null;
  is_active: boolean;
  feature_flags: Record<string, boolean | number>;
  created_at: string;
}

export interface AppUser {
  id: string;
  store_id: string | null;
  name: string;
  phone: string;
  password_hash: string;
  role: UserRole;
  permissions: Record<string, boolean>;
  is_active: boolean;
  created_at: string;
}

export interface InventoryItem {
  id: string;
  store_id: string;
  inventory_type: InventoryType;
  item_name: string;
  category: string | null;
  part_type: string | null;
  phone_brand: string | null;
  phone_model: string | null;
  compatible_models: string[];
  quality_source: QualitySource | null;
  quality_grade: QualityGrade | null;
  brand: string | null;
  supplier_name: string | null;
  purchase_price: number;
  last_purchase_price: number | null;
  default_selling_price: number;
  stock_qty: number;
  low_stock_threshold: number;
  rack_code: string | null;
  last_sold_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface StockPurchase {
  id: string;
  store_id: string;
  item_id: string | null;
  qty_added: number;
  unit_cost: number;
  total_cost: number;
  payment_mode: PaymentMode;
  supplier_name: string | null;
  purchase_date: string;
  created_by: string | null;
  created_at: string;
}

export interface SalesTransaction {
  id: string;
  store_id: string;
  sale_type: SaleType;
  item_id: string | null;
  repair_job_id: string | null;
  item_name: string | null;
  qty: number;
  cost_price: number;
  default_selling_price: number;
  actual_sold_price: number;
  profit_amount: number;
  payment_mode: PaymentMode;
  sale_date: string;
  created_by: string | null;
  created_at: string;
}

export interface RepairJob {
  id: string;
  store_id: string;
  customer_name: string;
  customer_phone: string | null;
  device_brand: string | null;
  device_model: string | null;
  issue_tags: string[];
  issue_notes: string | null;
  estimated_cost: number;
  final_bill: number | null;
  advance_paid: number;
  parts_cost_total: number;
  status: RepairStatus;
  created_at: string;
  updated_at: string;
}

export interface UdhaariEntry {
  id: string;
  store_id: string;
  customer_name: string;
  customer_phone: string | null;
  udhaari_date: string;
  total_amount: number;
  paid_amount: number;
  item_description: string | null;
  reminder_days: number;
  due_date: string | null;
  notes: string | null;
  status: UdhaariStatus;
  created_at: string;
}

export interface DailyExpense {
  id: string;
  store_id: string;
  amount: number;
  category: string | null;
  description: string | null;
  payment_mode: ExpensePaymentMode;
  expense_date: string;
  created_by: string | null;
  created_at: string;
}

export interface AppNotification {
  id: string;
  store_id: string;
  type: string;
  title: string;
  message: string | null;
  is_read: boolean;
  created_at: string;
}

export interface RepairJobPart {
  id: string;
  repair_job_id: string;
  item_id: string | null;
  qty: number;
  unit_cost: number;
  unit_sold_price: number;
}

export interface PlatformSettings {
  id: string;
  platform_name: string;
  default_logo_url: string | null;
  maintenance_mode: boolean;
  created_at: string;
}

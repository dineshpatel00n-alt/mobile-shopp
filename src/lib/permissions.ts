export const STAFF_PERMISSIONS = [
  'can_record_sales',
  'can_manage_inventory',
  'can_manage_repairs',
  'can_manage_udhaari',
  'can_add_expenses',
  'can_view_cost_and_profit',
  'can_view_reports',
] as const;

export type StaffPermission = (typeof STAFF_PERMISSIONS)[number];

export const PERMISSION_KEYS: Record<StaffPermission, string> = {
  can_record_sales: 'can_record_sales',
  can_manage_inventory: 'can_manage_inventory',
  can_manage_repairs: 'can_manage_repairs',
  can_manage_udhaari: 'can_manage_udhaari',
  can_add_expenses: 'can_add_expenses',
  can_view_cost_and_profit: 'can_view_cost_and_profit',
  can_view_reports: 'can_view_reports',
};

export interface PermissionHolder {
  role: 'owner' | 'staff' | 'super_admin';
  permissions: Record<string, boolean>;
}

export function can(
  user: PermissionHolder | null,
  perm: StaffPermission
): boolean {
  if (!user) return false;
  if (user.role === 'owner' || user.role === 'super_admin') return true;
  return user.permissions?.[perm] === true;
}

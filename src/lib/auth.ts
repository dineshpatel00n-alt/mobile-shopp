import { supabase } from '@/lib/supabase';
import { hashPassword } from '@/lib/password';
import type { AppUser, Store } from '@/lib/types';

export async function getPlatformSettings() {
  const { data, error } = await supabase.from('platform_settings').select('*').limit(1).maybeSingle();
  if (error) throw error;
  return data;
}

export async function loginWithPhone(phone: string, password: string): Promise<{ user: AppUser; store: Store | null }> {
  const clean = phone.replace(/\D/g, '');
  const { data: user, error } = await supabase
    .from('users')
    .select('*')
    .eq('phone', clean)
    .maybeSingle();
  if (error) throw error;
  if (!user) throw new Error('INVALID_CREDS');

  const hash = await hashPassword(password);
  if (user.password_hash !== hash) throw new Error('INVALID_CREDS');
  if (!user.is_active) throw new Error('INACTIVE');

  let store: Store | null = null;
  if (user.role === 'super_admin') {
    // super admin: no store
  } else if (user.store_id) {
    const { data: s, error: sErr } = await supabase
      .from('stores')
      .select('*')
      .eq('id', user.store_id)
      .maybeSingle();
    if (sErr) throw sErr;
    store = s;
    if (store && !store.is_active) throw new Error('SUSPENDED');
  }

  return { user, store };
}

export async function registerOwner(
  phone: string,
  ownerName: string,
  shopName: string,
  password: string
): Promise<{ user: AppUser; store: Store }> {
  const clean = phone.replace(/\D/g, '');
  const { data: existing } = await supabase
    .from('users')
    .select('id')
    .eq('phone', clean)
    .maybeSingle();
  if (existing) throw new Error('PHONE_TAKEN');

  const storeCode = await generateStoreCode();
  const { data: store, error: storeErr } = await supabase
    .from('stores')
    .insert({
      store_code: storeCode,
      shop_name: shopName,
      owner_name: ownerName,
      phone: clean,
      is_active: true,
      feature_flags: {},
    })
    .select()
    .single();
  if (storeErr) throw storeErr;

  const hash = await hashPassword(password);
  const { data: user, error: userErr } = await supabase
    .from('users')
    .insert({
      store_id: store.id,
      name: ownerName,
      phone: clean,
      password_hash: hash,
      role: 'owner',
      permissions: {},
      is_active: true,
    })
    .select()
    .single();
  if (userErr) throw userErr;

  return { user, store };
}

async function generateStoreCode(): Promise<string> {
  for (let i = 0; i < 10; i++) {
    const code = 'ST' + Math.floor(10000 + Math.random() * 90000).toString();
    const { data } = await supabase.from('stores').select('id').eq('store_code', code).maybeSingle();
    if (!data) return code;
  }
  throw new Error('CODE_GEN_FAILED');
}

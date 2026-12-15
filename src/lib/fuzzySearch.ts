import type { InventoryItem } from './types';

export interface SearchTok {
  raw: string;
  norm: string;
}

const ALIASES: Record<string, string[]> = {
  oppo: ['oppo', 'opo', 'op'],
  vivo: ['vivo', 'vvo'],
  samsung: ['samsung', 'samsang', 'sam'],
  tempered: ['tempered', 'tempar', 'glass', 'glass'],
  cover: ['cover', 'kavar', 'back'],
  folder: ['folder', 'foldar', 'combo', 'display'],
  earphone: ['earphone', 'earphones', 'handsfree', 'handfree'],
  cable: ['cable', 'kabel', 'usb', 'wire'],
  adapter: ['adapter', 'charger', 'aadaptor'],
};

export function normalize(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9\u0900-\u097F]+/g, '');
}

function fuzzIncludes(haystack: string, needle: string): boolean {
  // subsequence match for short tokens (typo tolerance)
  if (needle.length < 3) return haystack.includes(needle);
  if (haystack.includes(needle)) return true;
  let i = 0;
  for (let j = 0; j < haystack.length && i < needle.length; j++) {
    if (haystack[j] === needle[i]) i++;
  }
  if (i === needle.length && needle.length >= 3) {
    // require at least 70% sequential density to avoid false positives
    return needle.length / Math.max(haystack.length, 1) > 0.25;
  }
  return false;
}

export function fuzzyMatchItem(item: InventoryItem, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;

  const tokens = q.split(/\s+/).filter(Boolean);
  const haystacks: string[] = [
    normalize(item.item_name || ''),
    normalize(item.category || ''),
    normalize(item.part_type || ''),
    normalize(item.phone_brand || ''),
    normalize(item.phone_model || ''),
    normalize(item.brand || ''),
    normalize(item.quality_grade || ''),
    item.compatible_models.map(normalize).join(' '),
    item.phone_brand ? normalize(item.phone_brand) + normalize(item.phone_model || '') : '',
  ];
  const full = ' ' + haystacks.join(' ') + ' ';

  for (const tok of tokens) {
    const norm = normalize(tok);
    if (!norm) continue;
    const aliasWords = ALIASES[norm];
    const hit =
      haystacks.some((h) => h && fuzzIncludes(h, norm)) ||
      (aliasWords ? aliasWords.some((a) => full.includes(a)) : false) ||
      full.includes(norm);
    if (!hit) return false;
  }
  return true;
}

export function searchItems(items: InventoryItem[], query: string): InventoryItem[] {
  if (!query.trim()) return items;
  return items.filter((i) => fuzzyMatchItem(i, query));
}

export function scoreItem(item: InventoryItem, query: string): number {
  const q = normalize(query);
  if (!q) return 0;
  const name = normalize(item.item_name);
  if (name.startsWith(q)) return 100;
  if (name.includes(q)) return 80;
  const brandModel = normalize((item.phone_brand || '') + (item.phone_model || ''));
  if (brandModel.includes(q)) return 60;
  return 40;
}

export function sortSearchResults(items: InventoryItem[], query: string): InventoryItem[] {
  return [...items].sort((a, b) => scoreItem(b, query) - scoreItem(a, query));
}

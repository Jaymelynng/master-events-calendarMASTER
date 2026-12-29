// ============================================================================
// EARLY BIRD PRICES (Jayme 2026-12-29) - worked out from each gym's own iClass price table, never stored.
// The percents and the left-out words are rows in camp_early_bird, edited on
// Admin > Summer Camps > Master price list > Early bird settings.
// iClass takes a promo code off AFTER the sibling discount (proven on a CCP camp sale), so a 2nd / 3rd child's
// early bird price = the 2nd / 3rd child price in the table minus the percent.
// ============================================================================
import { wordMatches } from './bucketRules';

const bySort = (a, b) => (a.sort - b.sort) || (a.id - b.id);

// The early bird prices that are turned on, in order: [{ id, percent, label }]
export const activeSales = (rows) => (rows || []).filter(r => r.rule_type === 'sale' && r.is_active)
  .sort(bySort).map(r => ({ id: r.id, percent: Number(r.percent), label: r.label }));

// Is this price table a main camp? care = every camp on it is in the CAMP CARE bucket.
// names = the price table name + the iClass camp type names that use it.
export const isMainCamp = (care, names, rows) => {
  if (care) return false;
  const words = (rows || []).filter(r => r.rule_type === 'leave_out' && r.is_active).map(r => r.word);
  return !words.some(w => names.some(n => wordMatches(n, w)));
};

// Regular price minus the percent, to the cent (worked in cents: 355 at 15% off = 301.75, not rounded to 302).
export const salePrice = (amount, percent) => (amount == null ? null
  : Math.round((Math.round(Number(amount) * 100) * (100 - percent)) / 100) / 100);

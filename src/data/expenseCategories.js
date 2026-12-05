/**
 * Shared expense category registry.
 *
 * Keep transaction names stable and normalize older saved names at read time.
 * This is the single source of truth for the expense form, filters and dashboard.
 */
export const EXPENSE_CATEGORIES = [
  { id: 'food', name: 'Food & Dining', translationKey: 'food', icon: 'food' },
  { id: 'transport', name: 'Transportation', translationKey: 'transport', icon: 'transport' },
  { id: 'shopping', name: 'Shopping', translationKey: 'shopping', icon: 'shopping' },
  { id: 'bills', name: 'Bills & Utilities', translationKey: 'utilities', icon: 'bills' },
  { id: 'rent', name: 'Rent & Housing', translationKey: 'housing', icon: 'rent' },
  { id: 'health', name: 'Health & Fitness', translationKey: 'health', icon: 'health' },
  { id: 'charity', name: 'Halal & Charity', translationKey: 'charity', icon: 'charity' },
  { id: 'education', name: 'Education', translationKey: 'education', icon: 'education' },
  { id: 'entertainment', name: 'Entertainment', translationKey: 'entertainment', icon: 'entertainment' },
  { id: 'family', name: 'Family & Care', translationKey: 'family', icon: 'family' },
  { id: 'work', name: 'Work & Professional', translationKey: 'work', icon: 'work' },
  { id: 'other', name: 'Other', translationKey: 'other', icon: 'other', colSpan: 'col-span-2' },
];

export const DEFAULT_EXPENSE_CATEGORY_ORDER = EXPENSE_CATEGORIES.map(({ id }) => id);
export const ALL_EXPENSE_CATEGORIES_LABEL = 'All Categories';

const CATEGORY_BY_ID = new Map(EXPENSE_CATEGORIES.map((category) => [category.id, category]));

const normalizeKey = (value) => String(value ?? '')
  .normalize('NFKC')
  .trim()
  .toLowerCase()
  .replace(/&/g, 'and')
  .replace(/[’']/g, '')
  .replace(/[^a-z0-9]+/g, '');

const CATEGORY_LOOKUP = new Map();
for (const category of EXPENSE_CATEGORIES) {
  CATEGORY_LOOKUP.set(normalizeKey(category.id), category.id);
  CATEGORY_LOOKUP.set(normalizeKey(category.name), category.id);
}

const LEGACY_CATEGORY_ALIASES = {
  housing: 'rent',
  utilities: 'bills',
  wellness: 'health',
  healthcare: 'health',
  health: 'health',
  sadaqah: 'charity',
  charity: 'charity',
  transport: 'transport',
  food: 'food',
  groceries: 'food',
  dining: 'food',
  bills: 'bills',
  rent: 'rent',
  gifts: 'other',
  gift: 'other',
};

for (const [alias, categoryId] of Object.entries(LEGACY_CATEGORY_ALIASES)) {
  CATEGORY_LOOKUP.set(normalizeKey(alias), categoryId);
}

export const normalizeExpenseCategory = (value) => normalizeKey(value);

export const getExpenseCategoryId = (value) => {
  if (value === null || value === undefined || value === '') return null;
  return CATEGORY_LOOKUP.get(normalizeKey(value)) || null;
};

export const getExpenseCategory = (value) => {
  const id = getExpenseCategoryId(value);
  return id ? CATEGORY_BY_ID.get(id) || null : null;
};

export const getExpenseCategoryName = (value) => getExpenseCategory(value)?.name || null;

export const getExpenseCategoryLabel = (value, t) => {
  if (value === ALL_EXPENSE_CATEGORIES_LABEL) {
    return typeof t === 'function' ? t('finance.allCategories', ALL_EXPENSE_CATEGORIES_LABEL) : ALL_EXPENSE_CATEGORIES_LABEL;
  }
  const category = getExpenseCategory(value);
  if (!category) return String(value ?? '');
  return typeof t === 'function'
    ? t(`finance.categories.${category.translationKey}`, category.name)
    : category.name;
};

/** Return expense records only; aliases map old records to their current category. */
export const filterExpenseTransactionsByCategory = (transactions = [], category = null) => {
  const expenseTransactions = (Array.isArray(transactions) ? transactions : [])
    .filter((transaction) => transaction?.type === 'expense');

  if (!category || category === ALL_EXPENSE_CATEGORIES_LABEL) return expenseTransactions;

  const categoryId = getExpenseCategoryId(category);
  if (!categoryId) return [];
  return expenseTransactions.filter((transaction) => getExpenseCategoryId(transaction.category) === categoryId);
};

/** Sum a single category while keeping currencies isolated. */
export const calculateExpenseCategoryTotals = (transactions = [], category) => {
  const totals = {};
  filterExpenseTransactionsByCategory(transactions, category).forEach((transaction) => {
    if (getExpenseCategoryId(transaction.category) !== getExpenseCategoryId(category)) return;
    const currency = transaction.currency || 'AFN';
    totals[currency] = (totals[currency] || 0) + (Number(transaction.amount) || 0);
  });
  return totals;
};

/** Persist only stable category IDs; newly added categories are appended automatically. */
export const getOrderedExpenseCategories = (order = []) => {
  const requested = Array.isArray(order) ? order : [];
  const seen = new Set();
  const ids = [];

  requested.forEach((id) => {
    if (CATEGORY_BY_ID.has(id) && !seen.has(id)) {
      seen.add(id);
      ids.push(id);
    }
  });

  DEFAULT_EXPENSE_CATEGORY_ORDER.forEach((id) => {
    if (!seen.has(id)) {
      seen.add(id);
      ids.push(id);
    }
  });

  return ids.map((id) => CATEGORY_BY_ID.get(id));
};

/** Move one category before another, without losing unlisted or newly added categories. */
export const reorderExpenseCategoryOrder = (order = [], fromId, toId) => {
  const ids = getOrderedExpenseCategories(order).map(({ id }) => id);
  const fromIndex = ids.indexOf(fromId);
  const toIndex = ids.indexOf(toId);
  if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return ids;

  const [moved] = ids.splice(fromIndex, 1);
  ids.splice(toIndex, 0, moved);
  return ids;
};

export const sanitizeExpenseCategoryOrder = (order = []) => {
  if (!Array.isArray(order)) return [];
  const validIds = new Set(EXPENSE_CATEGORIES.map(({ id }) => id));
  return [...new Set(order.filter((id) => typeof id === 'string' && validIds.has(id)))];
};

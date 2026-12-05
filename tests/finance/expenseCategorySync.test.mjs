import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EXPENSE_CATEGORIES,
  calculateExpenseCategoryTotals,
  filterExpenseTransactionsByCategory,
  getExpenseCategoryId,
  getExpenseCategoryName,
  getOrderedExpenseCategories,
  reorderExpenseCategoryOrder,
  sanitizeExpenseCategoryOrder,
} from '../../src/data/expenseCategories.js';

const sampleTransactions = [
  { id: '1', type: 'expense', category: 'Food & Dining', amount: 100, currency: 'AFN' },
  { id: '2', type: 'expense', category: 'Housing', amount: 250, currency: 'AFN' },
  { id: '3', type: 'expense', category: 'Rent & Housing', amount: 50, currency: 'USD' },
  { id: '4', type: 'expense', category: 'Utilities', amount: 30, currency: 'AFN' },
  { id: '5', type: 'expense', category: 'Wellness', amount: 20, currency: 'AFN' },
  { id: '6', type: 'expense', category: 'Halal & Charity', amount: 15, currency: 'AFN' },
  { id: '7', type: 'income', category: 'Food & Dining', amount: 999, currency: 'AFN' },
];

test('one shared registry exposes unique stable IDs and canonical transaction names', () => {
  const ids = EXPENSE_CATEGORIES.map(({ id }) => id);
  const names = EXPENSE_CATEGORIES.map(({ name }) => name);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set(names).size, names.length);
  assert.equal(ids.length, 12);
});

test('older dashboard and saved category labels resolve to the current expense categories', () => {
  assert.equal(getExpenseCategoryId('Housing'), 'rent');
  assert.equal(getExpenseCategoryId('Utilities'), 'bills');
  assert.equal(getExpenseCategoryId('Wellness'), 'health');
  assert.equal(getExpenseCategoryId('Sadaqah'), 'charity');
  assert.equal(getExpenseCategoryId('Transport'), 'transport');
  assert.equal(getExpenseCategoryName('Housing'), 'Rent & Housing');
});

test('category filtering uses exact normalized category identity and excludes income', () => {
  assert.deepEqual(
    filterExpenseTransactionsByCategory(sampleTransactions, 'Rent & Housing').map(({ id }) => id),
    ['2', '3'],
  );
  assert.deepEqual(
    filterExpenseTransactionsByCategory(sampleTransactions, 'Bills & Utilities').map(({ id }) => id),
    ['4'],
  );
});

test('category totals sum values by currency without mixing currencies or transaction types', () => {
  assert.deepEqual(calculateExpenseCategoryTotals(sampleTransactions, 'rent'), {
    AFN: 250,
    USD: 50,
  });
  assert.deepEqual(calculateExpenseCategoryTotals(sampleTransactions, 'food'), { AFN: 100 });
});

test('category totals keep the Finance store USD fallback for legacy entries without currency', () => {
  assert.deepEqual(
    calculateExpenseCategoryTotals([{ type: 'expense', category: 'Other', amount: 5 }], 'other'),
    { USD: 5 },
  );
});

test('ordering removes invalid/duplicate IDs and appends categories introduced later', () => {
  const ordered = getOrderedExpenseCategories(['transport', 'food', 'food', 'unknown']);
  assert.equal(ordered[0].id, 'transport');
  assert.equal(ordered[1].id, 'food');
  assert.equal(ordered.length, EXPENSE_CATEGORIES.length);
  assert.equal(sanitizeExpenseCategoryOrder(['food', 'food', 'bad']).join(','), 'food');
});

test('drag reorder and keyboard/touch move reorder preserve every category exactly once', () => {
  const moved = reorderExpenseCategoryOrder([], 'food', 'other');
  assert.equal(moved.at(-1), 'food');
  assert.equal(new Set(moved).size, EXPENSE_CATEGORIES.length);
  assert.deepEqual(reorderExpenseCategoryOrder(moved, 'food', 'food'), moved);
});

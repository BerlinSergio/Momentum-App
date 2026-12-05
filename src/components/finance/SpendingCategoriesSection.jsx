import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowDown,
  ArrowUp,
  Briefcase,
  Car,
  Film,
  GraduationCap,
  GripVertical,
  Heart,
  Home,
  Leaf,
  MoreHorizontal,
  Receipt,
  RotateCcw,
  SlidersHorizontal,
  ShoppingBag,
  Utensils,
  Users,
  X,
} from 'lucide-react';
import StackedCurrencyDisplay from '../StackedCurrencyDisplay';
import {
  calculateExpenseCategoryTotals,
  getExpenseCategoryLabel,
  getOrderedExpenseCategories,
  reorderExpenseCategoryOrder,
} from '../../data/expenseCategories';

const CATEGORY_ICONS = {
  food: Utensils,
  transport: Car,
  shopping: ShoppingBag,
  bills: Receipt,
  rent: Home,
  health: Heart,
  charity: Leaf,
  education: GraduationCap,
  entertainment: Film,
  family: Users,
  work: Briefcase,
  other: MoreHorizontal,
};

const ICON_TONES = {
  food: 'text-amber-500 bg-amber-500/10',
  transport: 'text-sky-500 bg-sky-500/10',
  shopping: 'text-violet-500 bg-violet-500/10',
  bills: 'text-cyan-500 bg-cyan-500/10',
  rent: 'text-indigo-500 bg-indigo-500/10',
  health: 'text-rose-500 bg-rose-500/10',
  charity: 'text-emerald-500 bg-emerald-500/10',
  education: 'text-blue-500 bg-blue-500/10',
  entertainment: 'text-fuchsia-500 bg-fuchsia-500/10',
  family: 'text-orange-500 bg-orange-500/10',
  work: 'text-teal-500 bg-teal-500/10',
  other: 'text-slate-500 bg-slate-500/10',
};

export default function SpendingCategoriesSection({
  transactions = [],
  order = [],
  onOrderChange,
  onSelectCategory,
  onViewDetails,
  isDark = false,
}) {
  const { t } = useTranslation();
  const [isManagerOpen, setIsManagerOpen] = useState(false);
  const [draggedId, setDraggedId] = useState(null);
  const categories = useMemo(() => getOrderedExpenseCategories(order), [order]);
  const textMuted = isDark ? 'text-slate-400' : 'text-slate-500';
  const heading = isDark ? 'text-white' : 'text-slate-900';
  const cardSurface = isDark
    ? 'bg-black/40 border-white/10 shadow-lg'
    : 'bg-white/80 border-white/60 shadow-lg';

  const saveOrder = (nextOrder) => {
    if (typeof onOrderChange === 'function') onOrderChange(nextOrder);
  };

  const moveCategory = (categoryId, direction) => {
    const index = categories.findIndex((category) => category.id === categoryId);
    const target = categories[index + direction];
    if (!target) return;
    saveOrder(reorderExpenseCategoryOrder(categories.map(({ id }) => id), categoryId, target.id));
  };

  const handleDrop = (event, targetId) => {
    event.preventDefault();
    const sourceId = event.dataTransfer?.getData('text/plain') || draggedId;
    if (sourceId && sourceId !== targetId) {
      saveOrder(reorderExpenseCategoryOrder(categories.map(({ id }) => id), sourceId, targetId));
    }
    setDraggedId(null);
  };

  return (
    <section aria-labelledby="finance-spending-categories-heading" className="space-y-2">
      <div className="flex items-center justify-between gap-3 px-5">
        <h2 id="finance-spending-categories-heading" className={`text-xs font-semibold uppercase tracking-wider ${heading}`}>
          {t('finance.spendingCategories', 'Spending Categories')}
        </h2>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsManagerOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-primary hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {t('finance.manageCategories', 'Customize')}
          </button>
          <button
            type="button"
            onClick={onViewDetails}
            className="text-xs font-bold text-primary hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded"
          >
            {t('finance.viewDetails', 'View Details →')}
          </button>
        </div>
      </div>

      <div className="flex items-stretch gap-3.5 overflow-x-auto px-5 pb-2 pt-1 scrollbar-none">
        {categories.map((category) => {
          const Icon = CATEGORY_ICONS[category.icon] || MoreHorizontal;
          const totals = calculateExpenseCategoryTotals(transactions, category.id);
          return (
            <button
              key={category.id}
              type="button"
              onClick={() => onSelectCategory?.(category.name)}
              aria-label={t('finance.viewCategoryExpenses', { category: getExpenseCategoryLabel(category.id, t), defaultValue: `View ${category.name} expenses` })}
              className={`flex min-h-[120px] w-32 shrink-0 flex-col items-center justify-center gap-2 rounded-2xl border p-3 text-center transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${cardSurface}`}
            >
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${ICON_TONES[category.id] || 'bg-slate-500/10 text-slate-500'}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className={`max-w-[105px] truncate text-xs font-medium ${textMuted}`}>
                {getExpenseCategoryLabel(category.id, t)}
              </span>
              <StackedCurrencyDisplay
                grouped={totals}
                align="center"
                decimals={0}
                isDark={isDark}
                primaryClass={`text-sm font-bold text-center ${heading}`}
                secondaryClass={`text-[11px] font-medium text-center ${textMuted}`}
              />
            </button>
          );
        })}
      </div>

      {isManagerOpen && (
        <div
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsManagerOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="expense-category-order-title"
            className={`w-full max-w-md overflow-hidden rounded-3xl border shadow-2xl ${isDark ? 'border-white/10 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`}
          >
            <header className="flex items-start justify-between gap-3 border-b border-current/10 p-5">
              <div>
                <h3 id="expense-category-order-title" className="text-base font-bold">{t('finance.categoryOrderTitle', 'Customize category order')}</h3>
                <p className={`mt-1 text-xs leading-relaxed ${textMuted}`}>
                  {t('finance.categoryOrderDescription', 'Move your most-used categories to the top. Drag a row or use the arrow buttons.')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsManagerOpen(false)}
                aria-label={t('finance.closeCategoryOrder', 'Close category order settings')}
                className="rounded-xl p-2 hover:bg-current/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <ol className="max-h-[55vh] space-y-2 overflow-y-auto p-4">
              {categories.map((category, index) => (
                <li
                  key={category.id}
                  draggable
                  onDragStart={(event) => {
                    setDraggedId(category.id);
                    event.dataTransfer.effectAllowed = 'move';
                    event.dataTransfer.setData('text/plain', category.id);
                  }}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => handleDrop(event, category.id)}
                  onDragEnd={() => setDraggedId(null)}
                  className={`flex items-center gap-2 rounded-2xl border p-2.5 ${isDark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-slate-50'} ${draggedId === category.id ? 'opacity-40' : ''}`}
                >
                  <GripVertical className={`h-4 w-4 shrink-0 ${textMuted}`} aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">
                    {getExpenseCategoryLabel(category.id, t)}
                  </span>
                  <span className={`text-xs tabular-nums ${textMuted}`}>{index + 1}</span>
                  <button
                    type="button"
                    onClick={() => moveCategory(category.id, -1)}
                    disabled={index === 0}
                    aria-label={`${t('finance.moveUp', 'Move up')}: ${getExpenseCategoryLabel(category.id, t)}`}
                    title={t('finance.moveUp', 'Move up')}
                    className="rounded-lg p-1.5 hover:bg-current/10 disabled:cursor-not-allowed disabled:opacity-25"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveCategory(category.id, 1)}
                    disabled={index === categories.length - 1}
                    aria-label={`${t('finance.moveDown', 'Move down')}: ${getExpenseCategoryLabel(category.id, t)}`}
                    title={t('finance.moveDown', 'Move down')}
                    className="rounded-lg p-1.5 hover:bg-current/10 disabled:cursor-not-allowed disabled:opacity-25"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ol>

            <footer className="flex items-center justify-between gap-3 border-t border-current/10 p-4">
              <button
                type="button"
                onClick={() => saveOrder([])}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold ${isDark ? 'text-slate-300 hover:bg-white/10' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t('finance.resetOrder', 'Reset order')}
              </button>
              <button
                type="button"
                onClick={() => setIsManagerOpen(false)}
                className="rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-primary/20 hover:opacity-90"
              >
                {t('finance.done', 'Done')}
              </button>
            </footer>
          </section>
        </div>
      )}
    </section>
  );
}

import { useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import FormField, { inputClass } from './FormField';
import { CATEGORIES } from '../lib/categories';

const EMPTY = { q: '', venue: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' };

/** Drops blank values so the API only receives filters the user actually set. */
const toCriteria = (filters) =>
  Object.fromEntries(
    Object.entries(filters)
      .map(([key, value]) => [key, value.trim()])
      .filter(([, value]) => value !== ''),
  );

const validate = ({ minPrice, maxPrice, from, to }) => {
  if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice)) {
    return 'Min price must be less than or equal to max price';
  }
  if (from && to && from > to) return 'The "from" date must be on or before the "to" date';
  return null;
};

const chipClass = (active) =>
  `shrink-0 rounded-full border-2 px-4 py-1.5 text-sm font-semibold transition-colors ${
    active ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink hover:border-ink'
  }`;

/** Search box, category chips and an expandable panel of detailed filters. */
export default function SearchFilters({ onSearch }) {
  const [filters, setFilters] = useState(EMPTY);
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState(null);

  const apply = (next) => {
    const problem = validate(next);
    setError(problem);
    if (!problem) onSearch(toCriteria(next));
  };

  const hasFilters = Object.values(filters).some((value) => value !== '');

  const set = (key) => (e) => setFilters((f) => ({ ...f, [key]: e.target.value }));

  const pickCategory = (category) => {
    const next = { ...filters, category };
    setFilters(next);
    apply(next);
  };

  const clear = () => {
    setFilters(EMPTY);
    setError(null);
    onSearch({});
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        apply(filters);
      }}
      className="space-y-4"
      role="search"
    >
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <label htmlFor="search-q" className="sr-only">
            Event name
          </label>
          <Search size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
          <input
            id="search-q"
            type="search"
            placeholder="Search events by name"
            value={filters.q}
            onChange={set('q')}
            className={`${inputClass} pl-10`}
          />
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            aria-controls="more-filters"
            className="flex flex-1 items-center justify-center gap-2 rounded-lg border-2 border-line bg-white px-4 py-2.5 font-semibold hover:border-ink sm:flex-none"
          >
            <SlidersHorizontal size={17} aria-hidden="true" />
            More filters
          </button>
          <button type="submit" className="flex-1 rounded-lg bg-ink px-6 py-2.5 font-semibold text-white hover:bg-ink-soft sm:flex-none">
            Search
          </button>
        </div>
      </div>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Filter by category">
        <button type="button" aria-pressed={filters.category === ''} className={chipClass(filters.category === '')} onClick={() => pickCategory('')}>
          All
        </button>
        {CATEGORIES.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={filters.category === value}
            className={chipClass(filters.category === value)}
            onClick={() => pickCategory(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {expanded && (
        <div id="more-filters" className="grid gap-4 rounded-xl border-2 border-line bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
          <FormField label="Venue">
            {(p) => <input {...p} value={filters.venue} onChange={set('venue')} className={inputClass} placeholder="Any venue" />}
          </FormField>
          <FormField label="Category">
            {(p) => (
              <select {...p} value={filters.category} onChange={set('category')} className={inputClass}>
                <option value="">Any category</option>
                {CATEGORIES.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            )}
          </FormField>
          <FormField label="From date">
            {(p) => <input {...p} type="date" value={filters.from} onChange={set('from')} className={inputClass} />}
          </FormField>
          <FormField label="To date">
            {(p) => <input {...p} type="date" value={filters.to} onChange={set('to')} className={inputClass} />}
          </FormField>
          <FormField label="Min price">
            {(p) => <input {...p} type="number" min="0" inputMode="numeric" value={filters.minPrice} onChange={set('minPrice')} className={inputClass} placeholder="₹0" />}
          </FormField>
          <FormField label="Max price">
            {(p) => <input {...p} type="number" min="0" inputMode="numeric" value={filters.maxPrice} onChange={set('maxPrice')} className={inputClass} placeholder="Any" />}
          </FormField>
        </div>
      )}

      {hasFilters && (
        <button type="button" onClick={clear} className="text-sm font-semibold text-ink-soft underline underline-offset-4 hover:text-ink">
          Clear filters
        </button>
      )}

      {error && (
        <p role="alert" className="text-sm font-medium text-alert">
          {error}
        </p>
      )}
    </form>
  );
}

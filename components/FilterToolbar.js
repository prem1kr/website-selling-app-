'use client';

import { useCallback, useEffect, useState } from 'react';

export default function FilterToolbar({
  placeholder = 'Search...',
  targetSelector,
  rowSelector,
  searchLabel = 'Search',
  options = [],
  optionLabel = 'All',
  query: controlledQuery,
  filter: controlledFilter,
  onQueryChange,
  onFilterChange,
  refreshKey,
}) {
  const [localQuery, setLocalQuery] = useState('');
  const [localFilter, setLocalFilter] = useState(optionLabel);
  const query = controlledQuery === undefined ? localQuery : controlledQuery;
  const filter = controlledFilter === undefined ? localFilter : controlledFilter;

  const apply = useCallback((queryValue = query, filterValue = filter) => {
    const rows = document.querySelectorAll(rowSelector);
    const normalizedQuery = queryValue.trim().toLowerCase();

    rows.forEach((row) => {
      const matchesQuery = !normalizedQuery || row.textContent.toLowerCase().includes(normalizedQuery);
      const matchesFilter = !filterValue || filterValue === optionLabel || row.textContent.toLowerCase().includes(filterValue.toLowerCase());
      row.style.display = matchesQuery && matchesFilter ? '' : 'none';
    });

    if (targetSelector) {
      const target = document.querySelector(targetSelector);
      if (target) target.dataset.filtered = 'true';
    }
  }, [filter, optionLabel, query, rowSelector, targetSelector]);

  useEffect(() => {
    apply(query, filter);
  }, [apply, filter, query, refreshKey]);

  function changeQuery(event) {
    const value = event.target.value;
    if (onQueryChange) onQueryChange(value);
    else setLocalQuery(value);
    apply(value, filter);
  }

  function changeFilter(event) {
    const value = event.target.value;
    if (onFilterChange) onFilterChange(value);
    else setLocalFilter(value);
    apply(query, value);
  }

  return (
    <div className="table-toolbar">
      <div className="table-search"><span>⌕</span><input aria-label={searchLabel} value={query} onChange={changeQuery} placeholder={placeholder} /></div>
      {options.length > 0 && (
        <select className="filter-select" value={filter} onChange={changeFilter} aria-label={optionLabel}>
          <option value={optionLabel}>{optionLabel}</option>
          {options.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
      )}
    </div>
  );
}

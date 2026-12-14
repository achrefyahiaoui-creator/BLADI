import { useEffect, useMemo, useRef, useState } from 'react';
import { BEJAIA_COMMUNES } from '../../config.js';

export default function CommuneInput({ value, onChange, id = 'commune', placeholder = 'Start typing…', disabled = false }) {
  const [query, setQuery] = useState(value ?? '');
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const wrapRef = useRef(null);

  useEffect(() => { setQuery(value ?? ''); }, [value]);

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return BEJAIA_COMMUNES
      .filter((c) => c.toLowerCase().includes(q))
      .slice(0, 8);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    function onDown(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  function choose(name) {
    setQuery(name);
    onChange(name);
    setOpen(false);
  }

  function onKey(e) {
    if (!open || suggestions.length === 0) {
      if (e.key === 'ArrowDown') { setOpen(true); }
      return;
    }
    if (e.key === 'ArrowDown') { e.preventDefault(); setHighlight((h) => Math.min(h + 1, suggestions.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHighlight((h) => Math.max(h - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(suggestions[highlight]); }
    else if (e.key === 'Escape') { setOpen(false); }
  }

  return (
    <div ref={wrapRef} style={{ position: 'relative' }}>
      <input
        id={id}
        type="text"
        autoComplete="off"
        value={query}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); setHighlight(0); onChange(''); }}
        onFocus={() => { if (query.trim().length >= 2) setOpen(true); }}
        onKeyDown={onKey}
      />
      {open && suggestions.length > 0 && (
        <ul className="commune-suggestions" role="listbox">
          {suggestions.map((s, i) => (
            <li
              key={s}
              role="option"
              aria-selected={i === highlight}
              className={i === highlight ? 'active' : ''}
              onMouseEnter={() => setHighlight(i)}
              onMouseDown={(e) => { e.preventDefault(); choose(s); }}
            >
              {s}
            </li>
          ))}
        </ul>
      )}
      <style>{`
        .commune-suggestions {
          position: absolute;
          top: calc(100% + 4px); left: 0; right: 0;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--r-md);
          box-shadow: var(--shadow-md);
          list-style: none; margin: 0; padding: 4px 0;
          z-index: 20; max-height: 220px; overflow-y: auto;
        }
        .commune-suggestions li {
          padding: 8px 12px; cursor: pointer; font-size: var(--fs-sm); color: var(--text);
        }
        .commune-suggestions li:hover,
        .commune-suggestions li.active { background: var(--accent-soft); color: var(--accent); }
      `}</style>
    </div>
  );
}
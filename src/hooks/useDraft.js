import { useEffect, useState } from 'react';

/**
 * Persists form state to localStorage so a browser tab discard
 * (Chrome Memory Saver, tab reload, etc.) does not lose typed content.
 *
 * Usage:
 *   const [draft, setDraft, clearDraft] = useDraft('bladi-draft-report', {
 *     description: '', commune: '', coords: null
 *   });
 *
 * Then bind draft.description to the input, and setDraft({ ...draft, description: v }).
 *
 * Call clearDraft() after successful submit or explicit cancel.
 */
export function useDraft(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return initial;
      const parsed = JSON.parse(raw);
      // Merge so new fields added later don't break old drafts
      return { ...initial, ...parsed };
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore quota errors
    }
  }, [key, value]);

  function clearDraft() {
    try { localStorage.removeItem(key); } catch {}
    setValue(initial);
  }

  return [value, setValue, clearDraft];
}
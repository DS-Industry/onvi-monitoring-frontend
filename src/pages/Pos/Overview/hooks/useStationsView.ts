import { useState } from 'react';

export type StationsView = 'cards' | 'table';

const STORAGE_KEY = 'onvi:overview-stations-view';

const readView = (): StationsView => {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'table' ? 'table' : 'cards';
  } catch {
    return 'cards';
  }
};

/** Cards or table on the home page; the choice is remembered in the browser. */
export function useStationsView() {
  const [view, setView] = useState<StationsView>(readView);

  const changeView = (next: StationsView) => {
    setView(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // storage may be full or blocked; the choice just won't be remembered
    }
  };

  return [view, changeView] as const;
}

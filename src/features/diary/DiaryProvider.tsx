import Storage from 'expo-sqlite/kv-store';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { addDays, today } from '../../shared/dates';
import * as repo from './repository';
import type { Favorite, Food } from './types';

// App-wide diary state: access check, the food list (cached on the device so
// the picker works offline), favorites, the selected day and a version
// number that screens watch to reload after any change.

export type AccessStatus = 'checking' | 'ok' | 'denied' | 'error';

export type DiaryState = {
  access: AccessStatus;
  accessError: string | null;
  foods: Food[];
  foodById: Map<number, Food>;
  favorites: Favorite[];
  recentFoodIds: number[];
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  /** Goes up after every write; screens reload when it changes. */
  version: number;
  changed: () => void;
  retry: () => void;
  addFood: (food: Food) => void;
};

const DiaryContext = createContext<DiaryState | null>(null);

const FOODS_KEY = 'macro.foods';

function readFoods(): Food[] {
  try {
    const raw = Storage.getItemSync(FOODS_KEY);
    return raw ? (JSON.parse(raw) as Food[]) : [];
  } catch {
    return [];
  }
}

export function DiaryProvider({ children }: { children: ReactNode }) {
  const [access, setAccess] = useState<AccessStatus>('checking');
  const [accessError, setAccessError] = useState<string | null>(null);
  const [foods, setFoods] = useState<Food[]>(readFoods);
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [recentFoodIds, setRecent] = useState<number[]>([]);
  const [selectedDate, setSelectedDate] = useState(today);
  const [version, setVersion] = useState(0);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    repo
      .hasAccess()
      .then((ok) => {
        if (!active) return;
        setAccess(ok ? 'ok' : 'denied');
      })
      .catch((e: unknown) => {
        if (!active) return;
        setAccessError(e instanceof Error ? e.message : null);
        setAccess('error');
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  // Lists that change rarely: foods and favorites, plus recents.
  useEffect(() => {
    if (access !== 'ok') return;
    let active = true;
    repo
      .fetchFoods()
      .then((list) => {
        if (!active) return;
        setFoods(list);
        void Storage.setItem(FOODS_KEY, JSON.stringify(list)).catch(() => {});
      })
      .catch(() => {});
    repo
      .fetchFavorites()
      .then((list) => active && setFavorites(list))
      .catch(() => {});
    repo
      .fetchRecentFoodIds(addDays(today(), -30))
      .then((ids) => active && setRecent(ids))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [access, version]);

  const changed = useCallback(() => setVersion((v) => v + 1), []);
  const retry = useCallback(() => {
    setAccess('checking');
    setAttempt((a) => a + 1);
  }, []);
  const addFood = useCallback((food: Food) => {
    setFoods((list) =>
      [...list.filter((f) => f.id !== food.id), food].sort((a, b) =>
        a.name.localeCompare(b.name, 'pt-BR'),
      ),
    );
  }, []);

  const foodById = useMemo(
    () => new Map(foods.map((f) => [f.id, f] as const)),
    [foods],
  );

  const value = useMemo<DiaryState>(
    () => ({
      access,
      accessError,
      foods,
      foodById,
      favorites,
      recentFoodIds,
      selectedDate,
      setSelectedDate,
      version,
      changed,
      retry,
      addFood,
    }),
    [
      access,
      accessError,
      foods,
      foodById,
      favorites,
      recentFoodIds,
      selectedDate,
      version,
      changed,
      retry,
      addFood,
    ],
  );
  return (
    <DiaryContext.Provider value={value}>{children}</DiaryContext.Provider>
  );
}

export function useDiary(): DiaryState {
  const value = useContext(DiaryContext);
  if (!value) throw new Error('useDiary fora do DiaryProvider');
  return value;
}

type QueryState<T> = {
  data: T | undefined;
  loading: boolean;
  error: string | null;
  reload: () => void;
};

// Last result per key, so going back to a screen shows it at once.
const cache = new Map<string, unknown>();

/**
 * Runs `load` for `key` and again whenever the diary changes. Keeps the last
 * result on screen while it reloads.
 */
export function useDiaryQuery<T>(
  key: string,
  load: () => Promise<T>,
): QueryState<T> {
  const { version, access } = useDiary();
  const [tick, setTick] = useState(0);
  const [result, setResult] = useState<{
    request: string;
    key: string;
    data: T | undefined;
    error: string | null;
  } | null>(null);
  const loadRef = useRef(load);
  useLayoutEffect(() => {
    loadRef.current = load;
  });

  const request = `${key}|${version}|${tick}`;
  useEffect(() => {
    if (access !== 'ok') return;
    let active = true;
    loadRef
      .current()
      .then((data) => {
        if (!active) return;
        cache.set(key, data);
        setResult({ request, key, data, error: null });
      })
      .catch((e: unknown) => {
        if (!active) return;
        setResult({
          request,
          key,
          data: cache.get(key) as T | undefined,
          error: e instanceof Error ? e.message : 'Algo deu errado.',
        });
      });
    return () => {
      active = false;
    };
  }, [request, key, access]);

  const current = result?.key === key ? result : null;
  const data = current ? current.data : (cache.get(key) as T | undefined);
  const loading = result?.request !== request;
  const error = current?.error ?? null;
  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, loading, error, reload };
}

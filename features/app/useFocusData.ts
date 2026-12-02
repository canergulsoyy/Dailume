import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppServices, servicesSync } from './services';

interface FocusState<T> {
  data?: T;
  error?: Error;
  loading: boolean;
  /** Hangi tetikleyiciyle hesaplandığı (yeniden yükleme sayacı + anahtar) */
  runId?: string;
}

/**
 * Ekran odaklandığında veriyi (senkron SQLite okumaları) yeniden hesaplar.
 * `key` değişince veya `reload()` çağrılınca da yeniden hesaplanır. Hata durumunu döndürür;
 * ekranlar ErrorState + "Tekrar dene" gösterir.
 */
export function useFocusData<T>(compute: (s: AppServices) => T, key: unknown[] = []) {
  const [state, setState] = useState<FocusState<T>>({ loading: true });
  const [version, setVersion] = useState(0);
  const computeRef = useRef(compute);
  useEffect(() => {
    computeRef.current = compute;
  });
  const keyString = JSON.stringify(key);

  useFocusEffect(
    useCallback(() => {
      const runId = `${version}:${keyString}`;
      try {
        setState({ data: computeRef.current(servicesSync()), loading: false, runId });
      } catch (e) {
        setState({ error: e as Error, loading: false, runId });
      }
    }, [version, keyString]),
  );

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { ...state, reload };
}

export const useServices = () => servicesSync();

import { track } from '../analytics';
import { kv } from '../settings/storage';

/**
 * Açılış süresi ölçümü (PLAN Faz 7: soğuk açılış < 2 sn).
 * Ölçülen aralık: JS paketinin çalışmaya başlaması (index.ts) -> Bugün ekranının veriyle çizilmesi.
 * Native başlatma süresi bunun öncesindedir; cihazda Xcode Instruments ile ayrıca ölçülebilir.
 */

const KEY = 'perf.lastStartupMs';
let reported = false;

/** index.ts'teki perf-start modülünün kaydettiği zaman */
const jsStart = () => (globalThis as { __dailumeJsStart?: number }).__dailumeJsStart ?? null;

/** İlk anlamlı ekran hazır olduğunda bir kez çağrılır. */
export function markFirstScreenReady() {
  const start = jsStart();
  if (reported || start === null) return;
  reported = true;
  const ms = Date.now() - start;
  kv.set(KEY, ms);
  track('app_ready', { ms });
  if (__DEV__) console.warn(`[perf] açılış (JS -> Bugün ekranı): ${ms} ms`);
}

export function lastStartupMs(): number | null {
  const v = kv.getString(KEY);
  return v ? Number(v) : null;
}

/**
 * Platformdan bağımsız giriş noktası. Metro, .ios.tsx / .android.tsx dosyalarını seçer;
 * bu dosya yalnızca TypeScript çözümlemesi ve web/test ortamı içindir.
 */
import type { DailyWordProps } from './types';

const noop = () => undefined;
const DailyWord = {
  updateSnapshot: (_props: DailyWordProps) => noop(),
  updateTimeline: (_entries: { date: Date; props: DailyWordProps }[]) => noop(),
  reload: () => noop(),
};

export default DailyWord;

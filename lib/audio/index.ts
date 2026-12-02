import { AudioPlayer, AudioSource, AudioStatus, createAudioPlayer, preload, setAudioModeAsync } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import * as Speech from 'expo-speech';
import AUDIO from '../../assets/audio';

/**
 * Ses servisi (PLAN 2.1, Faz 2): önceden kaydedilmiş dosyalar `expo-audio` ile çalınır;
 * dosya yoksa `expo-speech` (cihaz TTS) yedeğine düşülür. Hız: 1x / 0.75x.
 *
 * Kaynak çözümleme sırası:
 * 1) uygulamayla paketlenen dosya (assets/audio/index.ts haritası; Pre-A1–A1)
 * 2) indirilmiş paket (documentDirectory/audio/...; A2 ve üstü)
 * 3) TTS yedeği
 */

export type Accent = 'us' | 'uk';
export type Rate = 1 | 0.75;

export interface PlayRequest {
  /** content.db'deki göreli ses yolu (words/x_us.m4a) */
  path: string | null;
  /** TTS yedeği için metin */
  text: string;
  accent: Accent;
  rate?: Rate;
  onEnd?: () => void;
}

let player: AudioPlayer | null = null;
let endListener: { remove(): void } | null = null;
let modePromise: Promise<void> | null = null;
let currentOnEnd: (() => void) | undefined;

export function resolveSource(path: string | null): AudioSource | null {
  if (!path) return null;
  const bundled = AUDIO[path];
  if (bundled) return bundled;
  try {
    const f = new File(Paths.document, 'audio', ...path.split('/'));
    if (f.exists) return { uri: f.uri };
  } catch {
    // indirilmiş paket yok
  }
  return null;
}

/**
 * Ses oturumu: sessiz moddayken de çalsın (dil öğrenme bağlamında beklenen davranış), diğer seslerle
 * karışsın. Çalmadan ÖNCE tamamlanmalı; aksi halde ilk ses sessiz anahtarı açıkken duyulmayabilir.
 * expo-speech varsayılan olarak uygulamanın ses oturumunu kullanır (useApplicationAudioSession).
 */
export function ensureMode(): Promise<void> {
  if (!modePromise) {
    modePromise = setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false }).catch(() => {
      modePromise = null; // sonraki çalmada tekrar dene
    });
  }
  return modePromise;
}

function getPlayer(): AudioPlayer {
  if (!player) {
    player = createAudioPlayer(null, { updateInterval: 100 });
    endListener = player.addListener('playbackStatusUpdate', (s: AudioStatus) => {
      if (s.didJustFinish) {
        const cb = currentOnEnd;
        currentOnEnd = undefined;
        cb?.();
      }
    });
  }
  return player;
}

/** İlk dokunuşta <300 ms için: kart açılınca kaynakları önceden yükle. */
export function preloadPaths(paths: (string | null)[]) {
  for (const p of paths) {
    const src = resolveSource(p);
    if (src) preload(src).catch(() => undefined);
  }
}

export async function stop() {
  currentOnEnd = undefined;
  try {
    player?.pause();
  } catch {
    // yok say
  }
  await Speech.stop().catch(() => undefined);
}

export async function play(req: PlayRequest): Promise<'file' | 'tts'> {
  await stop();
  await ensureMode();
  const rate = req.rate ?? 1;
  const src = resolveSource(req.path);
  if (src) {
    const p = getPlayer();
    currentOnEnd = req.onEnd;
    p.replace(src);
    p.setPlaybackRate(rate, 'high');
    p.play();
    return 'file';
  }
  Speech.speak(req.text, {
    language: req.accent === 'uk' ? 'en-GB' : 'en-US',
    // Cihaz TTS'i 1.0'da hızlı gelir; öğrenen için biraz yavaşlat.
    rate: rate === 1 ? 0.9 : 0.65,
    onDone: req.onEnd,
    useApplicationAudioSession: true,
  });
  return 'tts';
}

/** Tam diyalog dosyası için konum (sn); satır vurgulama için. */
export function currentTime(): number {
  return player?.currentTime ?? 0;
}

export function isFilePlaying(): boolean {
  return !!player?.playing;
}

export function release() {
  endListener?.remove();
  endListener = null;
  player?.remove();
  player = null;
}

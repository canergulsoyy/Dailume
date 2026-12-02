import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as audio from '../../lib/audio';
import { Dialog, DialogLine } from '../../lib/core/types';

/**
 * Diyalog oynatıcı (PLAN 5.5): tamamını dinle, satır satır dinle, çalınan satır vurgulanır, 0.75x / 1x.
 * - Tam diyalog dosyası ve satır zamanları (start_ms/end_ms) varsa: tek dosya çalınır,
 *   vurgu oynatma konumundan hesaplanır.
 * - Yoksa: satırlar sırayla çalınır (satır dosyası veya TTS yedeği). TTS'te konuşmacılar
 *   farklı aksanla seslendirilir (ABD / İngiltere) ki ayırt edilebilsin.
 */
export function useDialogPlayer(dialog: Dialog | undefined, lines: DialogLine[], rate: audio.Rate) {
  const [current, setCurrent] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [heard, setHeard] = useState<Set<number>>(new Set());
  const sequence = useRef<{ active: boolean }>({ active: false });
  const speakers = useMemo(() => [...new Set(lines.map((l) => l.speaker))], [lines]);

  const timed = !!dialog?.audio && lines.length > 0 && lines.every((l) => l.startMs != null && l.endMs != null);

  const accentFor = (line: DialogLine): audio.Accent => (speakers.indexOf(line.speaker) % 2 === 0 ? 'us' : 'uk');

  const markHeard = (i: number) => setHeard((h) => (h.has(i) ? h : new Set(h).add(i)));

  const stop = useCallback(() => {
    sequence.current.active = false;
    setPlaying(false);
    setCurrent(null);
    void audio.stop();
  }, []);

  const playLine = useCallback(
    (i: number, onEnd?: () => void) => {
      const line = lines[i];
      if (!line) return;
      setCurrent(i);
      setPlaying(true);
      markHeard(i);
      audio
        .play({
          path: line.audio,
          text: line.textEn,
          accent: accentFor(line),
          rate,
          onEnd: () => {
            if (onEnd) onEnd();
            else {
              setPlaying(false);
              setCurrent(null);
            }
          },
        })
        .catch(() => setPlaying(false));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lines, rate, speakers],
  );

  const playAll = useCallback(() => {
    if (timed && dialog?.audio) {
      sequence.current.active = true;
      setPlaying(true);
      audio
        .play({
          path: dialog.audio,
          text: lines.map((l) => l.textEn).join(' '),
          accent: 'us',
          rate,
          onEnd: () => {
            sequence.current.active = false;
            setPlaying(false);
            setCurrent(null);
            setHeard(new Set(lines.map((_, i) => i)));
          },
        })
        .catch(() => setPlaying(false));
      return;
    }
    sequence.current.active = true;
    const step = (i: number) => {
      if (!sequence.current.active) return;
      if (i >= lines.length) {
        sequence.current.active = false;
        setPlaying(false);
        setCurrent(null);
        return;
      }
      playLine(i, () => setTimeout(() => step(i + 1), 350));
    };
    step(0);
  }, [timed, dialog, lines, rate, playLine]);

  // Tam dosya modunda vurgulanan satırı oynatma konumundan hesapla
  useEffect(() => {
    if (!timed || !playing) return;
    const id = setInterval(() => {
      const ms = audio.currentTime() * 1000;
      const idx = lines.findIndex((l) => ms >= (l.startMs ?? 0) && ms < (l.endMs ?? 0));
      if (idx >= 0) {
        setCurrent(idx);
        markHeard(idx);
      }
    }, 120);
    return () => clearInterval(id);
  }, [timed, playing, lines]);

  useEffect(() => () => stop(), [stop]);

  return { current, playing, playAll, playLine: (i: number) => playLine(i), stop, heardAll: lines.length > 0 && heard.size >= lines.length };
}

import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import * as audio from '../lib/audio';
import { haptic, Text } from './ui';
import { useTheme } from './theme';

/**
 * Ses butonu: dosya varsa expo-audio, yoksa cihaz TTS. Basılınca anında görsel + haptik geri bildirim.
 * label: "ABD" / "İngiltere" / "Yavaş" gibi kısa etiket.
 */
export function AudioButton({
  path,
  text,
  accent,
  rate = 1,
  label,
  accessibilityLabel,
  onPlayed,
  size = 'md',
  variant = 'soft',
}: {
  path: string | null;
  text: string;
  accent: audio.Accent;
  rate?: audio.Rate;
  label?: string;
  accessibilityLabel: string;
  onPlayed?: () => void;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'soft' | 'solid';
}) {
  const t = useTheme();
  const [playing, setPlaying] = useState(false);
  const mounted = useRef(true);
  useEffect(
    () => () => {
      mounted.current = false;
    },
    [],
  );

  const onPress = useCallback(() => {
    haptic.light();
    setPlaying(true);
    audio
      .play({
        path,
        text,
        accent,
        rate,
        onEnd: () => mounted.current && setPlaying(false),
      })
      .then(() => onPlayed?.())
      .catch(() => setPlaying(false));
    // TTS bitiş olayı her cihazda gelmeyebilir: görsel durumu her halükarda sıfırla.
    setTimeout(() => mounted.current && setPlaying(false), 4000);
  }, [path, text, accent, rate, onPlayed]);

  const dim = size === 'lg' ? 64 : size === 'md' ? 48 : 44;
  const solid = variant === 'solid';
  const fg = solid ? t.colors.onAccent : t.colors.accentText;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ busy: playing }}
      onPress={onPress}
      style={({ pressed }) => ({
        minWidth: dim,
        height: dim,
        borderRadius: dim / 2,
        paddingHorizontal: label ? t.space.md : 0,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        backgroundColor: solid ? t.colors.accent : t.colors.accentSoft,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <Ionicons name={playing ? 'volume-high' : rate < 1 ? 'hourglass-outline' : 'volume-medium-outline'} size={size === 'lg' ? 28 : 20} color={fg} />
      {label ? (
        <View>
          <Text variant="label" style={{ color: fg }}>
            {label}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

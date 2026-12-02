import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { AppServices } from '../features/app/services';
import { ChoiceQuestion } from '../lib/games';
import { createTestServices } from '../tests/component-services';
import { ChoiceGame } from './games/ChoiceGame';
import { GameResult } from './games/GameResult';
import { ThemeProvider } from './theme';
import { WordDetail } from './WordDetail';

let mockServices: AppServices;
jest.mock('../features/app/services', () => ({ servicesSync: () => mockServices }));

beforeAll(async () => {
  mockServices = await createTestServices();
});

const wrap = async (ui: React.ReactElement) => render(<ThemeProvider>{ui}</ThemeProvider>);

describe('Detaylı kelime kartı (PLAN 5.4)', () => {
  it('kelime, Türkçe okunuş, IPA, anlam ve örnek cümleyi gösterir; çevrimdışı içerikten', async () => {
    const word = mockServices.content.getWord('tea')!;
    await wrap(<WordDetail word={word} />);
    expect(screen.getByRole('header', { name: 'tea' })).toBeTruthy();
    expect(screen.getByText(word.trPronunciation)).toBeTruthy();
    expect(screen.getByText(/\/tiː\//)).toBeTruthy();
    expect(screen.getByText('çay')).toBeTruthy();
    expect(screen.getByLabelText(/Turkish people love tea/)).toBeTruthy();
  });

  it('ABD, İngiltere ve yavaş ses butonları erişilebilir etiketli', async () => {
    await wrap(<WordDetail word={mockServices.content.getWord('tea')!} />);
    expect(screen.getByLabelText('tea kelimesini Amerikan aksanıyla dinle')).toBeTruthy();
    expect(screen.getByLabelText('tea kelimesini İngiliz aksanıyla dinle')).toBeTruthy();
    expect(screen.getByLabelText('Yavaş çal')).toBeTruthy();
  });

  it('örnek cümleye dokununca Türkçe çeviri açılır', async () => {
    await wrap(<WordDetail word={mockServices.content.getWord('milk')!} />);
    const row = screen.getByLabelText(/The baby drinks milk/);
    expect(screen.queryByText('Bebek süt içer.')).toBeNull();
    await fireEvent.press(row);
    expect(screen.getByText('Bebek süt içer.')).toBeTruthy();
  });

  it('favori butonu durumu değiştirir', async () => {
    await wrap(<WordDetail word={mockServices.content.getWord('bread')!} />);
    await fireEvent.press(screen.getByLabelText('Favorilere ekle'));
    expect(mockServices.user.isFavorite('bread')).toBe(true);
    expect(screen.getByLabelText('Favorilerden çıkar')).toBeTruthy();
  });
});

describe('Çoktan seçmeli oyun (PLAN 5.7)', () => {
  const questions: ChoiceQuestion[] = [
    { type: 'meaning', wordId: 'tea', prompt: 'tea', hint: 'tii', audio: null, options: ['çay', 'süt', 'ekmek', 'su'], answerIndex: 0 },
    { type: 'meaning', wordId: 'milk', prompt: 'milk', hint: 'milk', audio: null, options: ['su', 'süt', 'çay', 'peynir'], answerIndex: 1 },
  ];

  it('doğru ve yanlış cevabı metin + simgeyle gösterir, sonunda oyunu bir kez kaydeder', async () => {
    const onFinish = jest.fn();
    const spy = jest.spyOn(mockServices.learning, 'finishGame');
    await wrap(<ChoiceGame questions={questions} timed={false} onFinish={onFinish} />);

    await fireEvent.press(screen.getByLabelText('çay'));
    expect(screen.getByLabelText('çay, Doğru!')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Sonraki'));

    await fireEvent.press(screen.getByLabelText('su'));
    expect(screen.getByLabelText('su, Yanlış')).toBeTruthy();
    expect(screen.getByText('Doğru cevap: süt')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Bitir'));

    expect(spy).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0][0]).toMatchObject({ correct: 1, wrong: 1, xp: 2 });
    expect(onFinish.mock.calls[0][0].mistakes.map((w: { id: string }) => w.id)).toEqual(['milk']);
    expect(Array.isArray(onFinish.mock.calls[0][0].newBadges)).toBe(true);
  });

  it('hızlı alıştırmada süre biterse oyun yalnızca bir kez biter', async () => {
    jest.useFakeTimers();
    const onFinish = jest.fn();
    await wrap(<ChoiceGame questions={questions} timed onFinish={onFinish} />);
    await act(async () => {
      jest.advanceTimersByTime(65_000);
    });
    expect(onFinish).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });
});

describe('Oyun sonu ekranı', () => {
  it('skor, doğruluk ve hatalı kelimeleri listeler', async () => {
    await wrap(
      <GameResult
        outcome={{ score: 30, correct: 3, wrong: 1, xp: 6, mistakes: [mockServices.content.getWord('egg')!], newBadges: [] }}
        onAgain={jest.fn()}
      />,
    );
    expect(screen.getByText('30')).toBeTruthy();
    expect(screen.getByText('%75 doğru')).toBeTruthy();
    expect(screen.getByText('egg')).toBeTruthy();
  });
});

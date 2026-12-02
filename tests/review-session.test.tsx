import { fireEvent, render, screen } from '@testing-library/react-native';
import ReviewSession from '../app/review/session';
import { ThemeProvider } from '../components/theme';
import type { AppServices } from '../features/app/services';
import { KEYS, kv } from '../features/settings/storage';
import { createTestServices } from './component-services';

let mockServices: AppServices;
jest.mock('../features/app/services', () => ({ servicesSync: () => mockServices }));

describe('Hatırla: SRS tekrar oturumu (PLAN 5.6)', () => {
  beforeEach(async () => {
    kv.remove(KEYS.reviewSession);
    // Gerçek saatle: oturum "şimdi" zamanı gelmiş kartları sorar.
    mockServices = await createTestServices(() => new Date());
  });

  it('kart yoksa boş durum gösterir', async () => {
    await render(
      <ThemeProvider>
        <ReviewSession />
      </ThemeProvider>,
    );
    expect(screen.getByText('Şu an tekrar edilecek kart yok')).toBeTruthy();
  });

  it('cevabı gösterir, 4 derece butonu sunar; derecelendirme review_log ve SRS tarihini günceller', async () => {
    mockServices.learning.openWord('tea');
    mockServices.learning.openWord('milk');
    const before = mockServices.user.getProgress('tea')!.due;

    await render(
      <ThemeProvider>
        <ReviewSession />
      </ThemeProvider>,
    );
    expect(screen.getByText('1 / 2')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Cevabı göster'));
    for (const label of ['Tekrar', 'Zor', 'İyi', 'Kolay']) expect(screen.getByLabelText(label)).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('İyi'));
    expect(screen.getByText('2 / 2')).toBeTruthy();
    expect(mockServices.user.countEvents('recall_answered')).toBe(1);
    const rated = ['tea', 'milk'].map((id) => mockServices.user.getProgress(id)!).find((p) => p.reps === 1)!;
    expect(new Date(rated.due!).getTime()).toBeGreaterThan(new Date(before!).getTime());
  });

  it('yarıda kalan oturum kaldığı yerden devam eder', async () => {
    mockServices.learning.openWord('tea');
    mockServices.learning.openWord('milk');
    const first = await render(
      <ThemeProvider>
        <ReviewSession />
      </ThemeProvider>,
    );
    await fireEvent.press(screen.getByLabelText('Cevabı göster'));
    await fireEvent.press(screen.getByLabelText('Kolay'));
    await first.unmount();

    await render(
      <ThemeProvider>
        <ReviewSession />
      </ThemeProvider>,
    );
    expect(screen.getByText('Kaldığın yerden devam ediyorsun')).toBeTruthy();
    expect(screen.getByText('1 / 1')).toBeTruthy();
  });
});

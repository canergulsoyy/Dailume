import { CefrLevel, LEVELS } from '../core/types';

/**
 * 15 soruluk yerleştirme testi (PLAN 1.3, 5.12). Her seviyeden kelime anlamı soruları.
 * Bir seviye, o seviyedeki soruların en az %60'ı doğruysa geçilmiş sayılır; önerilen seviye
 * ardışık geçilen seviyelerin bir üstüdür. v1 içeriği A2'ye kadar olduğu için tavan A2'dir.
 */

export interface PlacementQuestion {
  level: CefrLevel;
  word: string;
  options: string[];
  answer: number;
}

export const PLACEMENT_QUESTIONS: PlacementQuestion[] = [
  { level: 'preA1', word: 'water', options: ['su', 'ekmek', 'kapı', 'gün'], answer: 0 },
  { level: 'preA1', word: 'mother', options: ['kardeş', 'anne', 'arkadaş', 'öğretmen'], answer: 1 },
  { level: 'preA1', word: 'red', options: ['büyük', 'mavi', 'kırmızı', 'yeni'], answer: 2 },
  { level: 'preA1', word: 'Thursday', options: ['salı', 'cumartesi', 'perşembe', 'pazar'], answer: 2 },
  { level: 'A1', word: 'borrow', options: ['ödünç almak', 'satın almak', 'ödünç vermek', 'kaybetmek'], answer: 0 },
  { level: 'A1', word: 'weather', options: ['hava durumu', 'mevsim', 'su', 'akşam'], answer: 0 },
  { level: 'A1', word: 'cheap', options: ['pahalı', 'ucuz', 'temiz', 'yavaş'], answer: 1 },
  { level: 'A1', word: 'ticket', options: ['bavul', 'bilet', 'harita', 'koltuk'], answer: 1 },
  { level: 'A2', word: 'appointment', options: ['başvuru', 'randevu', 'toplantı odası', 'izin'], answer: 1 },
  { level: 'A2', word: 'recently', options: ['yakında', 'nadiren', 'son zamanlarda', 'genellikle'], answer: 2 },
  { level: 'A2', word: 'improve', options: ['geliştirmek', 'kanıtlamak', 'karşılaştırmak', 'kaçırmak'], answer: 0 },
  { level: 'A2', word: 'neighbour', options: ['akraba', 'misafir', 'komşu', 'meslektaş'], answer: 2 },
  { level: 'B1', word: 'reliable', options: ['güvenilir', 'kıskanç', 'esnek', 'cömert'], answer: 0 },
  { level: 'B1', word: 'consider', options: ['ikna etmek', 'göz önünde bulundurmak', 'ertelemek', 'itiraz etmek'], answer: 1 },
  { level: 'B1', word: 'run out of', options: ['kaçmak', 'tükenmek', 'koşmaya başlamak', 'dışarı çıkmak'], answer: 1 },
];

export const PASS_RATIO = 0.6;
export const MAX_PLACEMENT_LEVEL: CefrLevel = 'A2';

/** answers[i] = seçilen şık indeksi, -1 = "Bilmiyorum" */
export function scorePlacement(answers: number[], questions = PLACEMENT_QUESTIONS): { level: CefrLevel; correct: number } {
  let correct = 0;
  const byLevel = new Map<CefrLevel, { ok: number; total: number }>();
  questions.forEach((q, i) => {
    const b = byLevel.get(q.level) ?? { ok: 0, total: 0 };
    b.total++;
    if (answers[i] === q.answer) {
      b.ok++;
      correct++;
    }
    byLevel.set(q.level, b);
  });
  let level: CefrLevel = 'preA1';
  for (const l of LEVELS) {
    const b = byLevel.get(l);
    if (!b) break;
    if (b.ok / b.total < PASS_RATIO) break;
    level = LEVELS[LEVELS.indexOf(l) + 1] ?? l;
  }
  if (LEVELS.indexOf(level) > LEVELS.indexOf(MAX_PLACEMENT_LEVEL)) level = MAX_PLACEMENT_LEVEL;
  return { level, correct };
}

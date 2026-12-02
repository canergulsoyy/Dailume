import fs from 'node:fs';
import path from 'node:path';
import { checkCategories, mergeSkeleton, parseSkeleton } from './skeleton';

describe('kelime iskeleti', () => {
  it('satırları çözer, hatalı seviye/türü bildirir', () => {
    const { entries, errors } = parseSkeleton('# yorum\nA1|cat-a|noun: cat, dog\nZ9|cat-a|thing: x\nbozuk satır');
    expect(entries.map((e) => e.headword)).toEqual(['cat', 'dog', 'x']);
    expect(errors).toHaveLength(3);
  });

  it('var olanları atlar, aynı kelimenin farklı türüne tür eki verir', () => {
    const { added, skipped } = mergeSkeleton(
      [{ headword: 'light', pos: 'noun' }],
      [
        { headword: 'light', pos: 'noun', level: 'A1', category: 'c' },
        { headword: 'light', pos: 'adjective', level: 'A1', category: 'c' },
        { headword: 'light', pos: 'adjective', level: 'A2', category: 'c' },
      ],
    );
    expect(skipped).toBe(2);
    expect(added.map((a) => a.id)).toEqual(['light-adjective']);
  });

  it('seviye kategori alt sınırının altında olamaz', () => {
    const errs = checkCategories(
      [
        { headword: 'tv', pos: 'noun', level: 'A1', category: 'cat-tech' },
        { headword: 'app', pos: 'noun', level: 'A2', category: 'cat-tech' },
        { headword: 'x', pos: 'noun', level: 'A2', category: 'yok' },
      ],
      { 'cat-tech': 'A2' },
    );
    expect(errs).toHaveLength(2);
  });

  it('gerçek iskelet dosyası kategorilerle tutarlı', () => {
    const cats = fs
      .readFileSync(path.join(__dirname, 'data', 'categories.csv'), 'utf8')
      .trim()
      .split(/\r?\n/)
      .slice(1)
      .map((l) => l.trim().split(','));
    const { entries } = parseSkeleton(fs.readFileSync(path.join(__dirname, 'data', 'skeleton.txt'), 'utf8'));
    expect(checkCategories(entries, Object.fromEntries(cats.map((c) => [c[0], c[6] as never])))).toEqual([]);
  });

  it('gerçek iskelet dosyası hatasız çözülür ve A1/A2 içerir', () => {
    const text = fs.readFileSync(path.join(__dirname, 'data', 'skeleton.txt'), 'utf8');
    const { entries, errors } = parseSkeleton(text);
    expect(errors).toEqual([]);
    expect(entries.filter((e) => e.level === 'A1').length).toBeGreaterThan(400);
    expect(entries.filter((e) => e.level === 'A2').length).toBeGreaterThan(800);
  });
});

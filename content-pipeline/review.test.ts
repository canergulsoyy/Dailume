import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { readCsv, toCsv, updateRow, wordKey } from './review';

describe('inceleme aracı CSV güncelleme', () => {
  const tmp = path.join(os.tmpdir(), `dailume-review-${process.pid}.csv`);
  beforeEach(() => {
    fs.writeFileSync(tmp, 'id,headword,pos,meaning_tr,example_en,status\n,cat,noun,kedi,"I like cats, really.",draft\nlight-adjective,light,adjective,,,pending\n');
  });
  afterAll(() => fs.rmSync(tmp, { force: true }));

  it('sütun sırasını ve virgüllü alanları korur', () => {
    const { columns, rows } = readCsv(tmp);
    expect(columns).toEqual(['id', 'headword', 'pos', 'meaning_tr', 'example_en', 'status']);
    expect(readCsv(tmp).rows[0].example_en).toBe('I like cats, really.');
    expect(toCsv(columns, rows)).toBe(fs.readFileSync(tmp, 'utf8'));
  });

  it('kimliksiz satırı headword|pos ile bulur, yalnız izinli alanları yazar', () => {
    expect(updateRow(tmp, wordKey, 'cat|noun', { meaning_tr: ' kedi; pisi ', status: 'approved', headword: 'dog' }, ['meaning_tr', 'status'])).toBe(true);
    const row = readCsv(tmp).rows[0];
    expect(row).toMatchObject({ headword: 'cat', meaning_tr: 'kedi; pisi', status: 'approved' });
  });

  it('bilinmeyen satırda false döner', () => {
    expect(updateRow(tmp, wordKey, 'yok', { status: 'approved' }, ['status'])).toBe(false);
  });
});

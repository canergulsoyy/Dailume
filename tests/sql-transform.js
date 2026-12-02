// Jest: drizzle migration .sql dosyalarını string olarak içe aktarır (Babel inline-import karşılığı).
module.exports = {
  process(sourceText) {
    return { code: `module.exports = ${JSON.stringify(sourceText)};` };
  },
};

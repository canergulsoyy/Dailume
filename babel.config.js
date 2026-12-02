module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    // Drizzle migration'ları (.sql) bundle içine string olarak gömülür.
    plugins: [['inline-import', { extensions: ['.sql'] }]],
  };
};

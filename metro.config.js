const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Drizzle migration dosyaları kaynak olarak, önceden derlenmiş content.db varlık olarak paketlenir.
config.resolver.sourceExts.push('sql');
config.resolver.assetExts.push('db');

module.exports = config;

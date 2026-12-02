// Giriş noktasında İLK değerlendirilen modül; bağımlılığı yoktur ki ölçüm başlangıcı gecikmesin.
(globalThis as { __dailumeJsStart?: number }).__dailumeJsStart ??= Date.now();

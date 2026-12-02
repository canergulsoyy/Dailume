// Giriş noktası. Sıra önemli:
// 1) açılış süresi ölçümünün başlangıcı (ilk değerlendirilen modül olmalı)
// 2) arka plan görevleri global kapsamda, uygulama kökünden önce tanımlanmalı
//    (expo-task-manager başsız çalıştırmada da bu dosyayı yükler)
import './features/app/perf-start';
import './tasks/background';
import 'expo-router/entry';

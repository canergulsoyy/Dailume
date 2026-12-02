import { openDatabases } from '../../db/client';
import { ContentRepository, createContentRepository } from '../../db/repositories/content';
import { createUserRepository, UserRepository } from '../../db/repositories/user';
import { createSrsEngine, SrsEngine } from '../../lib/srs';
import { track } from '../analytics';
import { createLearningService, LearningService } from '../learning/service';

/** Uygulama servisleri: tek örnek; React ağacı, arka plan görevi ve bildirim işleyici paylaşır. */
export interface AppServices {
  content: ContentRepository;
  user: UserRepository;
  srs: SrsEngine;
  learning: LearningService;
}

let services: Promise<AppServices> | null = null;
let ready: AppServices | null = null;

export function getServices(): Promise<AppServices> {
  if (!services) {
    services = (async () => {
      const [dbs, srs] = await Promise.all([openDatabases(), createSrsEngine()]);
      const content = createContentRepository(dbs.content);
      const user = createUserRepository(dbs.user);
      const learning = createLearningService({ content, user, srs, onEvent: track });
      ready = { content, user, srs, learning };
      return ready;
    })().catch((e) => {
      services = null;
      throw e;
    });
  }
  return services;
}

/** Açılış tamamlandıktan sonra senkron erişim (ekranlar yalnızca hazır olunca render edilir). */
export function servicesSync(): AppServices {
  if (!ready) throw new Error('Servisler henüz hazır değil');
  return ready;
}

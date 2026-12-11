import {
  applyBannerWindow,
  initDrawer,
  initFilter,
  initForms,
  initLightbox,
  initTheme,
  initVideos,
} from './behaviors';

let store: Storage | undefined;
try {
  store = localStorage;
} catch {
  store = undefined;
}
initTheme(document, store);
initDrawer(document);
applyBannerWindow(document);
initFilter(document);
initVideos(document);
initLightbox(document);
initForms(document);

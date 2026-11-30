import { registerSW } from 'virtual:pwa-register';

let updatePwa: (() => Promise<void>) | undefined;

export function registerPwa() {
  updatePwa = registerSW({
    immediate: true,
    onOfflineReady() {
      window.dispatchEvent(new Event('pwa-offline-ready'));
    },
    onNeedRefresh() {
      window.dispatchEvent(new Event('pwa-update-needed'));
    },
  });
}

export function applyPwaUpdate() {
  return updatePwa?.();
}

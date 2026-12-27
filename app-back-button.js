import { App } from '@capacitor/app';

App.addListener('backButton', async () => {
  const pdfHandled = window.__fourteenClosePdfPreview?.() === true;
  if (pdfHandled) return;
  const handled = window.__fourteenHandleBack?.() === true;
  if (!handled) {
    await App.exitApp();
  }
}).catch((error) => {
  console.warn('Android back-button handler could not be registered:', error);
});

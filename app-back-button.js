import { App } from '@capacitor/app';
import { Printer } from '@capgo/capacitor-printer';

// Native Android/iOS print bridge used by every PDF export.
window.__fourteenNativePrintHtml = async (html, name) => {
  await Printer.printHtml({ name: name || 'FOURTEEN ASSOCIATION', html });
};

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

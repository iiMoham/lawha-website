// The TikTok Pixel ("Lawha website" in TikTok Events Manager): which ads bring people here, and which of them ask
// to start. It loads on every page (Base.astro); the privacy policy says so and how to block it. There is no banner.
// A visitor who said "No thanks" while the site still had one (12 Dec 2026) keeps that choice in this browser.
// Only production builds load it: `astro dev` never talks to TikTok.
import './tiktok.js';

export const PIXEL_ID = 'DCE90NRC77U3TBBAC8VG';
/** Kept from the old banner: 'denied' means the visitor said no. */
const DECLINED = 'lawha.consent';

/** TikTok's standard events we send: a sent «start» form, and a tap on WhatsApp, e-mail or phone. */
export type PixelEvent = 'SubmitForm' | 'Contact';

interface Ttq {
  load(id: string): void;
  page(): void;
  track(event: PixelEvent): void;
}
const ttq = (): Ttq => (window as unknown as { ttq: Ttq }).ttq;

function declined(): boolean {
  try {
    return localStorage.getItem(DECLINED) === 'denied';
  } catch {
    return false;
  }
}

/** Loads the pixel and counts the page view. */
export function start(): void {
  if (!import.meta.env.PROD || declined()) return;
  ttq().load(PIXEL_ID);
  ttq().page();
}

/** Queues a TikTok event; it waits in the page until the pixel's script arrives (never, if it didn't load). */
export function track(event: PixelEvent): void {
  ttq().track(event);
}

/** Sends Contact when a WhatsApp, e-mail or phone link is followed, from anywhere on the page. */
export function watchContacts(): void {
  document.addEventListener('click', (e) => {
    const link = (e.target as Element | null)?.closest?.('a[href]');
    const href = link?.getAttribute('href') ?? '';
    if (/^(https:\/\/wa\.me\/|mailto:|tel:)/.test(href)) track('Contact');
  });
}

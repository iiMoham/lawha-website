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

/**
 * Loads the pixel and counts the page view, 1.5 seconds after the page has finished loading, when the phone is idle (or the
 * visitor scrolls or taps first): TikTok's script is about 650 KB, more than the rest of the page, so it waits
 * until the page is usable. Events tracked before then wait in the queue.
 */
export function start(): void {
  if (!import.meta.env.PROD || declined()) return;
  let done = false;
  const go = () => {
    if (done) return;
    done = true;
    for (const e of ['scroll', 'pointerdown', 'keydown'] as const) removeEventListener(e, go);
    ttq().load(PIXEL_ID);
    ttq().page();
  };
  const idle = () => setTimeout(() => ('requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 3000 }) : go()), 1500);
  for (const e of ['scroll', 'pointerdown', 'keydown'] as const) addEventListener(e, go, { once: true, passive: true });
  if (document.readyState === 'complete') idle();
  else addEventListener('load', idle, { once: true });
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

// The TikTok Pixel ("Lawha website" in TikTok Events Manager): which ads bring people here, and which of them ask
// to start. It loads only after the visitor taps «موافق» / "Accept" in the banner (Consent.astro), so until then
// nothing reaches TikTok. track() calls made before that wait in the page and are dropped with it if the visitor
// says no. The choice stays in this browser; «خيارات الكوكيز» / "Cookie choices" in the footer changes it.
// Only production builds load it: `astro dev` never talks to TikTok.
import './tiktok.js';

export const PIXEL_ID = 'DCE90NRC77U3TBBAC8VG';
const KEY = 'lawha.consent';

export type Choice = 'granted' | 'denied';
/** TikTok's standard events we send: a sent «start» form, and a tap on WhatsApp, e-mail or phone. */
export type PixelEvent = 'SubmitForm' | 'Contact';

interface Ttq {
  load(id: string): void;
  page(): void;
  track(event: PixelEvent): void;
  grantConsent(): void;
  revokeConsent(): void;
}
const ttq = (): Ttq => (window as unknown as { ttq: Ttq }).ttq;

let loaded = false;

/** The visitor's choice in this browser, or null if they haven't made one (or storage is blocked). */
export function choice(): Choice | null {
  try {
    const value = localStorage.getItem(KEY);
    return value === 'granted' || value === 'denied' ? value : null;
  } catch {
    return null;
  }
}

function load(): void {
  if (loaded || !import.meta.env.PROD) return;
  loaded = true;
  ttq().load(PIXEL_ID);
  ttq().page();
}

/** Loads the pixel if the visitor already said yes on an earlier visit. */
export function startIfAllowed(): void {
  if (choice() === 'granted') load();
}

export function choose(value: Choice): void {
  try {
    localStorage.setItem(KEY, value);
  } catch {
    // Private mode: the choice holds for this page only.
  }
  if (value === 'granted') {
    if (loaded) ttq().grantConsent();
    else load();
    return;
  }
  if (loaded) ttq().revokeConsent();
  forget();
}

/** Removes what the pixel keeps in this browser: its cookies (_ttp, ttcsid…) and its storage keys (tt_…). */
function forget(): void {
  const parts = location.hostname.split('.');
  const domains = ['', `; domain=${location.hostname}`, parts.length > 1 ? `; domain=.${parts.slice(-2).join('.')}` : ''];
  for (const cookie of document.cookie.split(';')) {
    const name = cookie.split('=')[0]?.trim() ?? '';
    if (!/^(_tt|ttcsid)/.test(name)) continue;
    for (const domain of domains) document.cookie = `${name}=; Max-Age=0; path=/${domain}`;
  }
  for (const store of [localStorage, sessionStorage]) {
    try {
      for (const key of Object.keys(store)) if (key.startsWith('tt_')) store.removeItem(key);
    } catch {
      // storage blocked: nothing kept there either
    }
  }
}

/** Queues a TikTok event; it's sent only if and when the visitor accepts. */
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

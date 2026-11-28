// Sends each «start» request to the CRM on the admin site (backend/functions/src/crm in the Lawha repo).
import type { Lead } from './emails.ts';

/** Puts the request on the admin's leads board. True when it's saved; a failure never stops the e-mail. */
export async function saveLead(env: { CRM_URL?: string | undefined; CRM_KEY?: string | undefined }, lead: Lead, send: typeof fetch = fetch): Promise<boolean> {
  if (!env.CRM_URL || !env.CRM_KEY) return false;
  try {
    const res = await send(env.CRM_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.CRM_KEY}` },
      body: JSON.stringify(lead),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error('crm save failed', res.status);
    return res.ok;
  } catch (e) {
    console.error('crm save failed', e);
    return false;
  }
}

import { describe, expect, it, vi } from 'vitest';
import { saveLead } from './crm.ts';
import type { Lead } from './emails.ts';

const lead: Lead = {
  name: 'Sara', phone: '0551234567', business: 'Cafe', kind: 'cafe', screens: '1', plan: '', city: '', email: '', notes: '', lang: 'ar',
};

describe('saveLead', () => {
  it('posts the lead with the key and reports success', async () => {
    const send = vi.fn(async () => new Response('{}', { status: 200 }));
    expect(await saveLead({ CRM_URL: 'https://crm.test/in', CRM_KEY: 'k' }, lead, send as never)).toBe(true);
    const [url, init] = send.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://crm.test/in');
    expect((init.headers as Record<string, string>)['Authorization']).toBe('Bearer k');
    expect(JSON.parse(init.body as string)).toMatchObject({ name: 'Sara', phone: '0551234567' });
  });

  it('is false, without throwing, when not set up, refused or offline', async () => {
    expect(await saveLead({}, lead)).toBe(false);
    expect(await saveLead({ CRM_URL: 'u', CRM_KEY: 'k' }, lead, (async () => new Response('', { status: 401 })) as never)).toBe(false);
    expect(await saveLead({ CRM_URL: 'u', CRM_KEY: 'k' }, lead, (async () => { throw new Error('down'); }) as never)).toBe(false);
  });
});

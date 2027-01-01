import { connectorKey } from './connector_keys.ts';

export const GSC_GATEWAY = 'https://connector-gateway.lovable.dev/google_search_console';
export async function gscHeaders() {
  const [lovableKey, connectionKey] = await Promise.all([connectorKey('lovable'), connectorKey('gsc')]);
  return { Authorization: `Bearer ${lovableKey}`, 'X-Connection-Api-Key': connectionKey, 'Content-Type': 'application/json' };
}

export type SiteEntry = { siteUrl: string; permissionLevel?: string };
export function matchingProperties(entries: SiteEntry[], targetUrl: string): string[] {
  const target = new URL(targetUrl);
  return entries.filter(entry => {
    if (entry.permissionLevel === 'siteUnverifiedUser') return false;
    if (entry.siteUrl.startsWith('sc-domain:')) {
      const domain = entry.siteUrl.slice(10).toLowerCase();
      return target.hostname === domain || target.hostname.endsWith(`.${domain}`);
    }
    try { return target.href.startsWith(new URL(entry.siteUrl).href); } catch { return false; }
  }).map(entry => entry.siteUrl);
}

export class GscSelectionRequired extends Error {
  constructor(public candidates: string[]) { super('Choose a verified Search Console property.'); }
}

/** List and revalidate stored selections on every server invocation. Never construct a property identifier. */
export async function resolveGscProperty(targetUrl: string, selected?: string): Promise<string> {
  const response = await fetch(`${GSC_GATEWAY}/webmasters/v3/sites`, { headers: await gscHeaders() });
  if (!response.ok) throw new Error(`GSC ${response.status}: ${await response.text()}`);
  const { siteEntry = [] } = await response.json();
  const candidates = matchingProperties(siteEntry, targetUrl);
  if (selected) {
    if (!candidates.includes(selected)) throw new Error('The selected Search Console property is not verified for this site.');
    return selected;
  }
  if (!candidates.length) throw new Error('No verified Search Console property covers this site.');
  if (candidates.length > 1) throw new GscSelectionRequired(candidates);
  return candidates[0];
}
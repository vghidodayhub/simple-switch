import { findDuplicateEvent, upsertGlobalEvent, validateGlobalEventInput } from './global_event_review.ts';

export const MAX_EVENT_FILE_BYTES = 8 * 1024 * 1024;
export const MAX_EVENT_FILE_RECORDS = 500;
export const EVENT_UPLOAD_PROMPT = '📎 Reply with your events .json file (Eventbrite export or standard event JSON). New listings stay private until you approve them. Duplicates are skipped. After upload, send /approve_all and confirm to publish all upcoming pending events.';

export function shouldPromptForEventUpload(command: string, argument: string): boolean {
  return (command === '/event' || command === '/events') && !argument.trim();
}

type JsonRow = Record<string, unknown>;
type Parsed = { ok: true; data: JsonRow[] } | { ok: false; reason: string };

export function isEventJsonDocument(document: unknown): boolean {
  if (!document || typeof document !== 'object') return false;
  const d = document as JsonRow;
  return /\.json$/i.test(String(d.file_name ?? '')) || d.mime_type === 'application/json';
}

export function parseEventFile(input: string): Parsed {
  let parsed: unknown;
  try { parsed = JSON.parse(input.replace(/^\uFEFF/, '').trim().replace(/^```(?:json)?\s*|\s*```$/g, '')); }
  catch { return { ok: false, reason: 'Invalid JSON. Upload the original .json export.' }; }
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && 'events' in parsed) {
    parsed = (parsed as JsonRow).events;
  }
  const rows = Array.isArray(parsed) ? parsed : [parsed];
  if (!rows.length || rows.length > MAX_EVENT_FILE_RECORDS) {
    return { ok: false, reason: `Upload between 1 and ${MAX_EVENT_FILE_RECORDS} events per file.` };
  }
  if (rows.some((r) => !r || typeof r !== 'object' || Array.isArray(r))) {
    return { ok: false, reason: 'The file must contain event objects, an array, or an {"events": [...]} object.' };
  }
  return { ok: true, data: rows as JsonRow[] };
}

function cleanText(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  return value.replace(/<[^>]*>/g, ' ').replace(/\r/g, '').trim() || null;
}

function eventbriteUrl(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  try {
    const url = new URL(value);
    if (/(^|\.)eventbrite\.[a-z.]+$/i.test(url.hostname)) { url.search = ''; url.hash = ''; }
    return url.toString();
  } catch { return value; }
}

export function normalizeEventFileRow(row: JsonRow): JsonRow {
  if ('starts_at' in row) return { ...row, full_description: cleanText(row.full_description), summary: cleanText(row.summary) };
  const type = String(row.event_format ?? '').toLowerCase();
  const title = String(row.title ?? row.name ?? '');
  const eventType = /hackathon/i.test(title) ? 'hackathon'
    : /competition|contest/i.test(type + ' ' + title) ? 'competition'
    : /workshop|class|seminar|training/.test(type) ? 'workshop'
    : /conference|convention|summit/.test(type) ? 'conference'
    : /festival/.test(type) ? 'campus_festival'
    : /career|job fair/i.test(title) ? 'career_opportunity' : 'other';
  const start = Date.parse(String(row.start_date ?? ''));
  let end: unknown = row.end_date;
  const duration = Number(row.duration_minutes);
  if (typeof end === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(end)) {
    // Scraper date-only ends do not mean midnight: use the supplied duration.
    end = Number.isFinite(start) && Number.isFinite(duration) && duration > 0
      ? new Date(start + duration * 60000).toISOString() : null;
  }
  const url = eventbriteUrl(row.url);
  const id = row.id === undefined ? null : String(row.id);
  return {
    title, event_type: eventType, organizer_name: row.organizer_name,
    summary: cleanText(row.description ?? row.summary), full_description: cleanText(row.full_description ?? row.description),
    official_url: url, source_url: eventbriteUrl(row.source_url ?? row.url),
    source_identity: id ? 'eventbrite' : null, source_event_id: id,
    format: row.is_online === true || row.location_type === 'online' ? 'online' : row.location_type === 'hybrid' ? 'hybrid' : 'in_person',
    country_code: row.venue_country, city_name: row.venue_city, region_name: row.venue_region,
    venue_name: row.venue_name, timezone: row.timezone ?? 'UTC',
    starts_at: row.start_date, ends_at: end || null, registration_deadline: row.sales_end_date ?? null,
    currency_code: row.currency,
    price_amount: row.is_free === true ? 0 : row.price_min ?? null,
    lifecycle_status: row.is_cancelled === true ? 'cancelled' : 'scheduled',
  };
}

export type EventImportSummary = { total: number; created: number; duplicates: number; skipped: number; invalid: number; errors: string[] };

export async function importEventRows(supabase: any, rows: JsonRow[], now = new Date(), progress?: (done: number) => Promise<unknown>): Promise<EventImportSummary> {
  const summary: EventImportSummary = { total: rows.length, created: 0, duplicates: 0, skipped: 0, invalid: 0, errors: [] };
  const recordError = (reason: string) => { summary.invalid++; if (summary.errors.length < 5) summary.errors.push(reason); };
  for (const [index, row] of rows.entries()) {
    try {
      const input = normalizeEventFileRow(row);
      const validated = validateGlobalEventInput(input);
      if (!validated.ok) { recordError(`Row ${index + 1}: ${validated.reason}`); continue; }
      const event = validated.data;
      if (Date.parse(event.starts_at) < now.getTime() || event.lifecycle_status === 'cancelled') { summary.skipped++; continue; }
      const duplicate = await findDuplicateEvent(supabase, event);
      if (!duplicate.ok) { recordError(duplicate.reason); continue; }
      if (duplicate.data) { summary.duplicates++; continue; }
      // Catch re-scraped listings with different source IDs but the same event facts.
      let query = supabase.from('global_events').select('id').eq('title', event.title).eq('starts_at', event.starts_at);
      query = event.country_code ? query.eq('country_code', event.country_code) : query.is('country_code', null);
      const { data: sameEvent, error } = await query.limit(1);
      if (error) { recordError(`${event.title}: could not check event facts for duplicates.`); continue; }
      if (sameEvent?.length) { summary.duplicates++; continue; }
      const result = await upsertGlobalEvent(supabase, input, { skipExisting: true });
      if (!result.ok) recordError(result.reason);
      else if (result.action === 'created') summary.created++;
      else summary.duplicates++;
    } catch { recordError(`Row ${index + 1}: could not save this event. Re-upload to retry safely.`); }
    finally { if (progress && (index + 1) % 25 === 0) await progress(index + 1); }
  }
  return summary;
}

type Tg = (method: string, body: JsonRow) => Promise<any>;

export async function readTelegramEventFile(document: JsonRow, tg: Tg, token: string, fetcher: typeof fetch = fetch): Promise<Parsed> {
  const file = await readTelegramJsonText(document, tg, token, fetcher);
  return file.ok ? parseEventFile(file.text) : file;
}

/** Downloads an uploaded .json document (8 MB cap) and returns its text. */
export async function readTelegramJsonText(document: JsonRow, tg: Tg, token: string, fetcher: typeof fetch = fetch): Promise<{ ok: true; text: string } | { ok: false; reason: string }> {
  if (!isEventJsonDocument(document)) return { ok: false, reason: 'Please upload a .json file.' };
  if (typeof document.file_id !== 'string' || !document.file_id) return { ok: false, reason: 'Telegram did not provide a file ID. Please upload again.' };
  if (Number(document.file_size) > MAX_EVENT_FILE_BYTES) return { ok: false, reason: 'The file exceeds 8 MB. Split it into smaller JSON files.' };
  try {
    const file = await tg('getFile', { file_id: document.file_id });
    if (!file?.file_path || Number(file.file_size) > MAX_EVENT_FILE_BYTES) return { ok: false, reason: 'Could not retrieve this file, or it exceeds 8 MB.' };
    const response = await fetcher(`https://api.telegram.org/file/bot${token}/${file.file_path}`, { signal: AbortSignal.timeout(30000) });
    if (!response.ok) { await response.body?.cancel(); return { ok: false, reason: 'Could not download the JSON file. Please upload again.' }; }
    const reader = response.body?.getReader();
    if (!reader) return { ok: false, reason: 'The file is empty.' };
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > MAX_EVENT_FILE_BYTES) { await reader.cancel(); return { ok: false, reason: 'The file exceeds 8 MB.' }; }
      chunks.push(part.value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    return { ok: true, text: new TextDecoder().decode(bytes) };
  } catch {
    // Never log download errors: their URLs contain the private Telegram token.
    return { ok: false, reason: 'Could not read the Telegram file. Please upload again.' };
  }
}
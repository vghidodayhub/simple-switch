import { upsertAdminHackathon, validateHackathonEventData } from './hackathon_review.ts';

/**
 * Hackathon listings uploaded as a .json file. New listings are published like
 * any admin /hackathon submission; a listing that already exists (same id,
 * slug or official link) is skipped, never edited.
 */

export const MAX_HACKATHON_FILE_RECORDS = 100;
export const HACKATHON_UPLOAD_HEADING = '🎪 Hackathon listings';

type JsonRow = Record<string, unknown>;
type Parsed = { ok: true; data: JsonRow[] } | { ok: false; reason: string };

/** True when an upload was sent for hackathons: a /hackathon caption, or a reply to /hackathon or its template. */
export function isHackathonUploadRequest(caption: unknown, repliedText: unknown): boolean {
  const isCommand = (value: unknown) => typeof value === 'string' && /^\/hackathons?(@\w+)?(\s|$)/i.test(value.trim());
  return isCommand(caption) || isCommand(repliedText) ||
    (typeof repliedText === 'string' && repliedText.trim().startsWith(HACKATHON_UPLOAD_HEADING));
}

export function parseHackathonFile(input: string): Parsed {
  let parsed: unknown;
  try { parsed = JSON.parse(input.replace(/^\uFEFF/, '').trim().replace(/^```(?:json)?\s*|\s*```$/g, '')); }
  catch { return { ok: false, reason: 'Invalid JSON. Upload the original .json file.' }; }
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    const wrapper = parsed as JsonRow;
    if (Array.isArray(wrapper.hackathons)) parsed = wrapper.hackathons;
    else if (Array.isArray(wrapper.events)) parsed = wrapper.events;
  }
  const rows = Array.isArray(parsed) ? parsed : [parsed];
  if (!rows.length || rows.length > MAX_HACKATHON_FILE_RECORDS) {
    return { ok: false, reason: `Upload between 1 and ${MAX_HACKATHON_FILE_RECORDS} hackathons per file.` };
  }
  if (rows.some((row) => !row || typeof row !== 'object' || Array.isArray(row))) {
    return { ok: false, reason: 'The file must contain a hackathon object, an array, or a {"hackathons": [...]} object.' };
  }
  return { ok: true, data: rows as JsonRow[] };
}

/** A row written in the hackathon format rather than the global-events one. */
export function isHackathonRow(row: JsonRow): boolean {
  if ('starts_at' in row || 'start_date' in row || 'event_type' in row) return false;
  return 'event_start_date' in row || 'event_end_date' in row || 'prize_pool_inr' in row || 'tech_themes' in row ||
    ('mode' in row && 'registration_deadline' in row);
}

export function isHackathonFile(rows: JsonRow[]): boolean {
  return rows.length > 0 && rows.every(isHackathonRow);
}

export type HackathonImportSummary = {
  total: number; created: number; duplicates: number; ended: number; invalid: number;
  errors: string[]; listings: Array<{ title: string; slug: string }>;
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function alreadyListed(supabase: any, row: JsonRow, officialUrl: string): Promise<boolean> {
  const checks: Array<[string, string]> = [['official_url', officialUrl]];
  if (typeof row.slug === 'string' && row.slug.trim()) checks.push(['slug', row.slug.trim()]);
  if (typeof row.id === 'string' && UUID_PATTERN.test(row.id.trim())) checks.push(['id', row.id.trim()]);
  for (const [column, value] of checks) {
    const { data, error } = await supabase.from('hackathons').select('id').eq(column, value).limit(1);
    if (error) throw new Error('duplicate check failed');
    if (data?.length) return true;
  }
  return false;
}

export async function importHackathonRows(
  supabase: any,
  rows: JsonRow[],
  now = new Date(),
  progress?: (done: number) => Promise<unknown>,
): Promise<HackathonImportSummary> {
  const summary: HackathonImportSummary = { total: rows.length, created: 0, duplicates: 0, ended: 0, invalid: 0, errors: [], listings: [] };
  const recordError = (reason: string) => { summary.invalid++; if (summary.errors.length < 5) summary.errors.push(reason); };
  for (const [index, row] of rows.entries()) {
    const label = `Row ${index + 1}${typeof row.title === 'string' && row.title.trim() ? ` (${row.title.trim().slice(0, 60)})` : ''}`;
    try {
      const validated = validateHackathonEventData(row, { allowEmptyDescription: true, allowMissingEventDates: true });
      if (!validated.ok) { recordError(`${label}: ${validated.reason}`); continue; }
      const event = validated.data;
      if (!event.event_start_date || !event.event_end_date) {
        recordError(`${label}: Both event_start_date and event_end_date are required for a live listing.`);
        continue;
      }
      if (Date.parse(event.event_end_date) < now.getTime()) { summary.ended++; continue; }
      if (await alreadyListed(supabase, row, event.official_url)) { summary.duplicates++; continue; }
      const result = await upsertAdminHackathon(supabase, row);
      if (!result.ok) recordError(`${label}: ${result.reason}`);
      else if (result.action === 'created') { summary.created++; summary.listings.push({ title: result.event.title, slug: result.slug }); }
      else summary.duplicates++;
    } catch { recordError(`${label}: could not save this hackathon. Re-upload to retry safely.`); }
    finally { if (progress && (index + 1) % 25 === 0 && index + 1 < rows.length) await progress(index + 1); }
  }
  return summary;
}

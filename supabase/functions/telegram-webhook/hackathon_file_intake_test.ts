import { importHackathonRows, isHackathonFile, isHackathonUploadRequest, parseHackathonFile } from './hackathon_file_intake.ts';

function assert(value: unknown, message: string): asserts value { if (!value) throw new Error(message); }
function assertEqual(actual: unknown, expected: unknown, message: string) {
  if (actual !== expected) throw new Error(`${message} Expected ${String(expected)}, received ${String(actual)}.`);
}

const NOW = new Date('2026-12-20T00:00:00Z');
const hackathon = {
  title: 'Campus AI Buildathon',
  organizer_name: 'North College',
  official_url: 'https://events.example.in/register',
  mode: 'online',
  registration_deadline: '2027-01-10T18:29:59.000Z',
  event_start_date: '2027-01-20T18:30:00.000Z',
  event_end_date: '2027-01-21T18:29:59.000Z',
  prize_pool_inr: 100000,
  tech_themes: ['AI/ML'],
  short_description: 'Build practical tools for campus communities.',
};

function store(records: Record<string, any>[] = []) {
  const writes: string[] = [];
  const from = (_table: string) => {
    const filters: Array<[string, unknown]> = [];
    let pending: Record<string, any> | undefined;
    let action: 'insert' | 'update' | undefined;
    const matching = () => records.filter((r) => filters.every(([k, v]) => r[k] === v));
    const q: any = {
      select: () => q,
      eq: (k: string, v: unknown) => { filters.push([k, v]); return q; },
      limit: async (n: number) => ({ data: matching().slice(0, n), error: null }),
      maybeSingle: async () => ({ data: matching()[0] ?? null, error: null }),
      insert: (values: Record<string, any>) => { action = 'insert'; pending = values; return q; },
      update: (values: Record<string, any>) => { action = 'update'; pending = values; return q; },
      single: async () => {
        writes.push(action ?? 'read');
        if (action === 'insert') { records.push(pending!); return { data: { slug: pending!.slug }, error: null }; }
        const row = matching()[0];
        if (row) Object.assign(row, pending);
        return { data: row ? { slug: row.slug } : null, error: null };
      },
    };
    return q;
  };
  return { from, records, writes };
}

Deno.test('a file is treated as hackathons when captioned /hackathon or sent as a reply to it', () => {
  assert(isHackathonUploadRequest('/hackathon', undefined), 'A /hackathon caption must select hackathons.');
  assert(isHackathonUploadRequest('', '/hackathon@thebulletinbriefsbot'), 'A reply to /hackathon must select hackathons.');
  assert(isHackathonUploadRequest(undefined, '🎪 Hackathon listings\nLive verified listings: 4'), 'A reply to the template must select hackathons.');
  assert(!isHackathonUploadRequest('/events', '📎 Reply with your events .json file'), 'Event uploads must stay events.');
});

Deno.test('hackathon files are recognised by their fields and event files are not', () => {
  assert(isHackathonFile([hackathon]), 'Hackathon rows must be recognised.');
  assert(!isHackathonFile([{ title: 'Conf', event_type: 'conference', starts_at: '2027-02-02T10:00:00Z' }]), 'Global events must not be recognised as hackathons.');
  assert(!isHackathonFile([{ title: 'Class', start_date: '2027-02-02T18:00:00+01:00', url: 'https://www.eventbrite.com/e/x' }]), 'Eventbrite exports must not be recognised as hackathons.');
  assert(!isHackathonFile([hackathon, { title: 'Conf', starts_at: '2027-02-02T10:00:00Z' }]), 'Mixed files must stay with the event flow.');
});

Deno.test('hackathon files accept an object, an array or a wrapper, up to 100 listings', () => {
  assertEqual((parseHackathonFile(JSON.stringify(hackathon)) as any).data.length, 1, 'One object is a one-row file.');
  assertEqual((parseHackathonFile(JSON.stringify({ hackathons: [hackathon, hackathon] })) as any).data.length, 2, 'A wrapper is unwrapped.');
  assert(parseHackathonFile(JSON.stringify(Array(100).fill(hackathon))).ok, '100 listings are allowed.');
  assert(!parseHackathonFile(JSON.stringify(Array(101).fill(hackathon))).ok, '101 listings are refused.');
  assert(!parseHackathonFile('not json').ok, 'Invalid JSON is refused.');
  assert(!parseHackathonFile('[1]').ok, 'Non-object rows are refused.');
});

Deno.test('import publishes new listings, skips existing ones untouched, and reports ended and invalid rows', async () => {
  const existing = { id: 'a', slug: 'old-hack', official_url: 'https://old.example.in/', title: 'Old title', status: 'published' };
  const db = store([existing]);
  const summary = await importHackathonRows(db, [
    hackathon,
    { ...hackathon, title: 'Same link again' },
    { ...hackathon, title: 'Renamed old hack', official_url: 'https://old.example.in/' },
    { ...hackathon, title: 'Finished Hack', official_url: 'https://done.example.in/', event_start_date: '2026-01-01T00:00:00Z', event_end_date: '2026-01-02T00:00:00Z', registration_deadline: '2025-12-20T00:00:00Z' },
    { ...hackathon, title: 'No link', official_url: 'nope' },
    { ...hackathon, title: 'No dates', official_url: 'https://nodates.example.in/', event_start_date: undefined, event_end_date: undefined },
  ], NOW);
  assertEqual(summary.created, 1, 'Only the new listing is created.');
  assertEqual(summary.duplicates, 2, 'A repeat in the file and an existing listing are both skipped.');
  assertEqual(summary.ended, 1, 'A finished hackathon is not published.');
  assertEqual(summary.invalid, 2, 'Rows without a valid link or dates are reported.');
  assertEqual(db.writes.filter((w) => w === 'update').length, 0, 'Existing listings are never edited.');
  assertEqual(existing.title, 'Old title', 'The existing listing keeps its content.');
  const created = db.records[1];
  assertEqual(created.status, 'published', 'New listings are published.');
  assertEqual(created.is_verified, true, 'New listings are verified.');
  assertEqual(summary.listings[0].slug, created.slug, 'The summary links the new listing.');
});

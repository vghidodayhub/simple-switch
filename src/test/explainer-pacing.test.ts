import { describe, expect, it } from "vitest";
import { explainerPulseSkip } from "../../supabase/functions/telegram-webhook/explainer_pacing";

const now = Date.parse("2026-12-18T04:00:00Z");
const base = { awaitingReview: 0, lastDraftedAt: null as string | null, paused: false, backlog: 5 };

describe("scheduled explainer drafting", () => {
  it("drafts when nothing is waiting and a day has passed", () => {
    expect(explainerPulseSkip({ ...base, lastDraftedAt: "2026-12-17T04:00:00Z" }, now)).toBeNull();
  });
  it("skips while a draft awaits review", () => {
    expect(explainerPulseSkip({ ...base, awaitingReview: 1 }, now)).toBe("draft awaiting review");
  });
  it("writes at most one draft a day", () => {
    expect(explainerPulseSkip({ ...base, lastDraftedAt: "2026-12-17T20:00:00Z" }, now)).toBe("too soon");
  });
  it("stays paused after an AI credit error", () => {
    expect(explainerPulseSkip({ ...base, paused: true }, now)).toBe("paused on AI credits");
  });
});

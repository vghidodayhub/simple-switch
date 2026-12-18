/** Pacing rule for the scheduled explainer run: one draft a day, never a pile awaiting review. */
export const EXPLAINER_MIN_GAP_HOURS = 20;

export function explainerPulseSkip(
  state: { awaitingReview: number; lastDraftedAt: string | null; paused: boolean; backlog: number },
  now: number = Date.now(),
): string | null {
  if (state.awaitingReview > 0) return 'draft awaiting review';
  if (state.paused) return 'paused on AI credits';
  if (state.lastDraftedAt && now - new Date(state.lastDraftedAt).getTime() < EXPLAINER_MIN_GAP_HOURS * 3600_000) return 'too soon';
  if (state.backlog <= 0) return 'backlog empty';
  return null;
}

/**
 * How much slower the envelope open plays than its authored pacing.
 *
 * The open is compositor-only, so slowing it does not reduce per-frame cost;
 * it only makes each frame travel less, which reads as smoother on a weak
 * display. The same reasoning as `DEFAULT_CELEBRATION_SPEED`.
 *
 * `?revealSpeed=` overrides it for a single page load so the pacing can be
 * compared on a real phone without a rebuild, mirroring `?celebrateSpeed=`.
 */

export const DEFAULT_REVEAL_SPEED = 2.5;

const MIN_REVEAL_SPEED = 1;
const MAX_REVEAL_SPEED = 4;

export function revealSpeedFromSearch(
	search: string,
	fallback: number = DEFAULT_REVEAL_SPEED
): number {
	const raw = new URLSearchParams(search).get('revealSpeed');
	if (raw === null || raw.trim() === '') return fallback;

	const value = Number(raw);
	if (!Number.isFinite(value)) return fallback;

	return Math.min(MAX_REVEAL_SPEED, Math.max(MIN_REVEAL_SPEED, value));
}

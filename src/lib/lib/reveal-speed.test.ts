import { describe, expect, it } from 'vitest';
import { DEFAULT_REVEAL_SPEED, revealSpeedFromSearch } from './reveal-speed';

describe('revealSpeedFromSearch', () => {
	it('reads a decimal multiplier', () => {
		expect(revealSpeedFromSearch('?revealSpeed=1.25')).toBe(1.25);
		expect(revealSpeedFromSearch('?revealSpeed=3')).toBe(3);
	});

	// The clamp keeps a hand-edited URL from turning the open into a screensaver.
	it('clamps values to the safe range', () => {
		expect(revealSpeedFromSearch('?revealSpeed=9')).toBe(4);
		expect(revealSpeedFromSearch('?revealSpeed=0.1')).toBe(1);
	});

	it('falls back on a missing or invalid value', () => {
		expect(revealSpeedFromSearch('')).toBe(DEFAULT_REVEAL_SPEED);
		expect(revealSpeedFromSearch('?revealSpeed=slow')).toBe(DEFAULT_REVEAL_SPEED);
		expect(revealSpeedFromSearch('?revealSpeed=', 1.5)).toBe(1.5);
	});
});

import { browser } from '$app/environment';

export interface ParallaxOptions {
	/** How far the element travels, in px, across a full viewport of scroll. */
	speed?: number;
	/** Hard cap, so a tall section cannot drag an ornament off its edge. */
	max?: number;
}

/**
 * A small scroll parallax for decorative elements. It writes the `translate`
 * property rather than `transform`, so an element that is also mirrored or
 * scaled keeps that transform. Reduced motion opts out entirely, and the
 * listener is passive and rAF-throttled.
 */
export function parallax(node: HTMLElement, options: ParallaxOptions = {}) {
	if (!browser) return;

	if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

	let speed = options.speed ?? 0.06;
	let max = options.max ?? 48;
	let ticking = false;
	let frame = 0;

	const update = () => {
		ticking = false;

		const rect = node.getBoundingClientRect();
		const viewport = window.innerHeight || 1;
		// -1 above the viewport, 0 centred, 1 below.
		const progress = (rect.top + rect.height / 2 - viewport / 2) / viewport;
		const offset = Math.max(-max, Math.min(max, progress * speed * 100));

		node.style.translate = `0 ${offset.toFixed(2)}px`;
	};

	const onScroll = () => {
		if (ticking) return;
		ticking = true;
		frame = requestAnimationFrame(update);
	};

	update();
	window.addEventListener('scroll', onScroll, { passive: true });
	window.addEventListener('resize', onScroll, { passive: true });

	return {
		update(next: ParallaxOptions) {
			speed = next.speed ?? speed;
			max = next.max ?? max;
			update();
		},
		destroy() {
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onScroll);
			cancelAnimationFrame(frame);
			node.style.translate = '';
		}
	};
}

import { browser } from '$app/environment';

export interface ParallaxOptions {
	/**
	 * How far the element travels, in px, across a full viewport of scroll.
	 * Positive values lead the scroll; negative values lag behind it.
	 */
	speed?: number;
	/** Hard cap, in px, so a tall section cannot drag an ornament off its edge. */
	max?: number;
	/**
	 * `page` tracks `scrollY`, which suits elements near the top of the document.
	 * `element` tracks the element's own progress through the viewport, which is
	 * what mid-page and closing sections need: by the time the footer is visible,
	 * `scrollY` is already saturated and a page-based offset would sit still.
	 */
	mode?: 'page' | 'element';
}

type Subscriber = () => void;

/**
 * One rAF loop and one pair of listeners for every parallax element on the
 * page, rather than a listener per instance.
 */
const subscribers = new Set<Subscriber>();
let scheduled = false;

function schedule() {
	if (scheduled) return;
	scheduled = true;
	requestAnimationFrame(() => {
		scheduled = false;
		for (const update of subscribers) update();
	});
}

function subscribe(update: Subscriber) {
	subscribers.add(update);
	if (subscribers.size === 1) {
		window.addEventListener('scroll', schedule, { passive: true });
		window.addEventListener('resize', schedule, { passive: true });
	}
}

function unsubscribe(update: Subscriber) {
	subscribers.delete(update);
	if (subscribers.size === 0) {
		window.removeEventListener('scroll', schedule);
		window.removeEventListener('resize', schedule);
	}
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

	let speed = options.speed ?? 60;
	let max = options.max ?? 80;
	let mode = options.mode ?? 'element';
	let offset = 0;

	const update = () => {
		const viewport = window.innerHeight || 1;
		let progress: number;

		if (mode === 'page') {
			// 0 at the top, 1 once the first viewport has passed.
			progress = Math.min(window.scrollY, viewport) / viewport;
		} else {
			const rect = node.getBoundingClientRect();
			// `rect.top` already includes the translate written last frame, so
			// subtract it to measure the element's resting position. Without this
			// the element's own offset feeds back into its progress.
			const top = rect.top - offset;
			// -1 above the viewport, 0 centred, 1 below.
			progress = (top + rect.height / 2 - viewport / 2) / viewport;
		}

		offset = Math.max(-max, Math.min(max, progress * speed));
		node.style.translate = `0 ${offset.toFixed(2)}px`;
	};

	subscribe(update);
	update();

	return {
		update(next: ParallaxOptions) {
			speed = next.speed ?? speed;
			max = next.max ?? max;
			mode = next.mode ?? mode;
			update();
		},
		destroy() {
			unsubscribe(update);
			node.style.translate = '';
		}
	};
}

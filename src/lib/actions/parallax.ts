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

interface Subscriber {
	/** Off-screen elements are skipped entirely, so they cannot force layout. */
	active: boolean;
	/** Measures the element. Runs before any write, so all reads share one layout. */
	read: () => void;
	/** Computes and writes the offset from whatever `read` measured. */
	write: () => void;
}

const subscribers = new Set<Subscriber>();
let scheduled = false;

/*
 * `svh`, not `innerHeight`. On a phone the browser toolbar hides and reappears
 * as you scroll, and `innerHeight` changes with it. The parallax divides by the
 * viewport, so that change used to land as a jump exactly when the scroll
 * settled. The small viewport height is stable across the toolbar, while still
 * tracking a real window or orientation resize.
 */
let probe: HTMLDivElement | null = null;
let viewport = 0;

function readViewport() {
	if (!probe) {
		probe = document.createElement('div');
		probe.setAttribute('aria-hidden', 'true');
		probe.style.cssText =
			'position:fixed;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none;';
		document.body.appendChild(probe);
	}
	// Falls back to `innerHeight` if the browser cannot resolve `svh`.
	viewport = probe.getBoundingClientRect().height || window.innerHeight || 1;
}

function schedule() {
	if (scheduled) return;
	scheduled = true;
	requestAnimationFrame(() => {
		scheduled = false;

		// Read first, then write. Interleaving them made every subscriber force
		// a fresh layout after the previous one's style write, which is what
		// dropped the hero to a crawl on a budget phone.
		for (const subscriber of subscribers) {
			if (subscriber.active) subscriber.read();
		}
		for (const subscriber of subscribers) {
			if (subscriber.active) subscriber.write();
		}
	});
}

function onResize() {
	readViewport();
	schedule();
}

function subscribe(subscriber: Subscriber) {
	subscribers.add(subscriber);
	if (subscribers.size === 1) {
		readViewport();
		window.addEventListener('scroll', schedule, { passive: true });
		window.addEventListener('resize', onResize, { passive: true });
	}
}

function unsubscribe(subscriber: Subscriber) {
	subscribers.delete(subscriber);
	if (subscribers.size === 0) {
		window.removeEventListener('scroll', schedule);
		window.removeEventListener('resize', onResize);
		probe?.remove();
		probe = null;
		viewport = 0;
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
	// The translate actually applied to the node. `offset` can move by less than
	// the write threshold, so the two are not always equal.
	let written = 0;

	// Element mode measures once per frame in the shared read phase; page mode
	// has nothing to measure.
	let measuredTop = 0;
	let measuredHeight = 0;

	const read = () => {
		if (mode !== 'element') return;
		const rect = node.getBoundingClientRect();
		// `rect.top` already includes the translate applied last frame, so
		// subtract that to measure the element's resting position.
		measuredTop = rect.top - written;
		measuredHeight = rect.height;
	};

	const write = () => {
		let progress: number;

		if (mode === 'page') {
			// 0 at the top, 1 once the first viewport has passed.
			progress = Math.min(window.scrollY, viewport) / viewport;
		} else {
			// -1 above the viewport, 0 centred, 1 below.
			progress = (measuredTop + measuredHeight / 2 - viewport / 2) / viewport;
		}

		const next = Math.max(-max, Math.min(max, progress * speed));

		// The hero spends most of the page clamped. Rewriting the same translate
		// on every scroll costs a style recalculation for no visible change.
		if (Math.abs(next - written) < 0.05) {
			offset = next;
			return;
		}

		offset = next;
		written = next;
		node.style.translate = `0 ${offset.toFixed(2)}px`;
	};

	const subscriber: Subscriber = { active: true, read, write };

	// Only elements near the viewport are measured. Without this, the two footer
	// plants forced a layout on every scroll of the hero, thousands of pixels
	// away, and the shared rAF callback finished late enough to make the hero
	// snap when the scroll stopped.
	const observer = new IntersectionObserver(
		([entry]) => {
			const active = entry.isIntersecting;
			if (active === subscriber.active) return;
			subscriber.active = active;
			if (active) schedule();
		},
		{ rootMargin: '100% 0px' }
	);
	observer.observe(node);

	subscribe(subscriber);
	read();
	write();

	return {
		update(next: ParallaxOptions) {
			speed = next.speed ?? speed;
			max = next.max ?? max;
			mode = next.mode ?? mode;
			read();
			write();
		},
		destroy() {
			observer.disconnect();
			unsubscribe(subscriber);
			node.style.translate = '';
		}
	};
}

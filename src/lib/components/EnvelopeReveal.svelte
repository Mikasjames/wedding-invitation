<script lang="ts">
	import type { Snippet } from 'svelte';
	import { onMount } from 'svelte';
	import { browser } from '$app/environment';
	import { reveal, openInvite } from '$lib/state/reveal.svelte';
	import { ambience } from '$lib/audio/ambience.svelte';
	import { confettiScale, isLowEnd } from '$lib/lib/device';
	import {
		celebrationFromSearch,
		DEFAULT_CELEBRATION,
		resolveCelebration,
		type CelebrationKind
	} from '$lib/lib/celebration';
	import { DEFAULT_REVEAL_SPEED, revealSpeedFromSearch } from '$lib/lib/reveal-speed';
	import { wedding } from '$lib/lib/wedding';
	import CelebrationFx from './CelebrationFx.svelte';
	import MusicToggle from './MusicToggle.svelte';
	import Ornament from './Ornament.svelte';

	interface Props {
		children?: Snippet;
		monogram?: string;
		hint?: string;
		withMusic?: boolean;
		/** Which effect plays on open. See `$lib/lib/celebration`. */
		celebration?: CelebrationKind;
	}

	let {
		children,
		monogram = 'M & L',
		hint = 'Tap the seal to open',
		withMusic = true,
		celebration = DEFAULT_CELEBRATION
	}: Props = $props();

	type Phase = 'closed' | 'breaking' | 'flap' | 'letter' | 'leaving' | 'gone';

	let reduced = $state(false);
	let lowEnd = $state(browser ? isLowEnd() : false);
	/** 1 plays the authored pacing; >1 stretches every phase of the open. */
	let speed = $state(DEFAULT_REVEAL_SPEED);
	let phase = $state<Phase>(reveal.opened ? 'gone' : 'closed');
	let sealEl = $state<HTMLButtonElement | null>(null);
	let guard = false;
	let timers: ReturnType<typeof setTimeout>[] = [];
	/** Resolved from props, then optionally overridden by `?celebrate=` on mount. */
	let celebrationOverride = $state<CelebrationKind | undefined>(undefined);
	const celebrationKind = $derived(celebrationOverride ?? celebration);
	let burst = $state(0);

	const celebrationState = $derived(
		resolveCelebration(celebrationKind, {
			reducedMotion: reduced,
			lowEnd,
			confettiScale: confettiScale()
		})
	);

	/** When the envelope finishes leaving. Lifted out of `handleOpen` so the
	 *  scroll unlock can be derived against it. */
	let goneAt = $state(0);

	/**
	 * Scroll is handed back separately from the envelope being dismissed. Those
	 * are different deadlines: the envelope is gone well before the invitation
	 * finishes fading in, so unlocking on `dismissed` showed the scrollbar thumb
	 * over a half-faded page and let a stray scroll move content that had not
	 * landed yet. Initialised from `reveal.opened` so a route entered mid-reveal
	 * is already scrollable, matching how `phase` starts at `gone`.
	 */
	let scrolling = $state(reveal.opened);

	const breaking = $derived(phase !== 'closed');
	const dismissed = $derived(phase === 'gone');
	const leaving = $derived(phase === 'leaving' || phase === 'gone');

	/** Authored timing stretched by the pacing multiplier, in whole ms. */
	const paced = (ms: number) => Math.round(ms * speed);

	/**
	 * Pacing for the open. `speed` stretches every animation, including the
	 * plants' own unfurl, and the resulting numbers are handed to the
	 * stylesheet as custom properties so the CSS transitions cannot drift from
	 * the timer schedule. The settle buffers in `handleOpen` and `SCROLL_TAIL`
	 * are slack, not animation, so they stay fixed.
	 */
	const timings = $derived(
		reduced
			? {
					flapDelay: 0,
					flap: 0,
					letter: 0,
					hold: 0,
					fade: 240,
					sealExit: 240,
					content: 0,
					contentFade: 240,
					sprigFade: 240,
					sprigLead: 0,
					sprigStagger: 0
				}
			: {
					flapDelay: paced(430),
					flap: paced(820),
					letter: paced(900),
					hold: paced(450),
					fade: paced(520),
					sealExit: paced(420),
					content: paced(2900),
					contentFade: paced(1200),
					sprigFade: paced(900),
					sprigLead: paced(250),
					sprigStagger: paced(140)
				}
	);

	/**
	 * The plants unfurl alongside the invitation's fade rather than trailing it:
	 * they start a beat after it begins and land just before it ends. Scaling
	 * both the fade and the lead keeps that relationship at any `speed`, so the
	 * hero does not surface alone and then wait for the botanicals.
	 */
	const sprigDelay = $derived(
		Math.max(0, timings.content + timings.contentFade - timings.sprigFade - timings.sprigLead)
	);

	/**
	 * The entrance delay is spent once the invitation has surfaced. Clearing it
	 * lets a later resize or rotation apply the plants' responsive opacity
	 * straight away instead of waiting out the entrance again.
	 */
	let sprigSettled = $state(false);

	/**
	 * The scrollbar is handed back by the content's `transitionend`, so it always
	 * follows the fade itself rather than a timer that can run ahead of it when
	 * the main thread is busy. `goneAt` stays a floor, so the envelope can never
	 * outlast the content, and the timer is only a fallback for the reduced-motion
	 * path (where the transition is removed) or a transition that never reports.
	 */
	const SCROLL_TAIL = 120;
	const SCROLL_FALLBACK = 1200;

	const scrollUnlockAt = $derived(
		Math.max(goneAt, timings.content + timings.contentFade + SCROLL_TAIL)
	);

	/** Reduced motion has no transition to wait for, so the fallback is the unlock. */
	const scrollFallbackAt = $derived(reduced ? scrollUnlockAt : scrollUnlockAt + SCROLL_FALLBACK);

	function unlockScroll() {
		scrolling = true;
		sprigSettled = true;
	}

	onMount(() => {
		reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		celebrationOverride = celebrationFromSearch(window.location.search, celebration);
		speed = revealSpeedFromSearch(window.location.search);

		sealEl?.focus({ preventScroll: true });

		return () => {
			for (const t of timers) clearTimeout(t);
		};
	});

	function handleContentTransitionEnd(event: TransitionEvent) {
		if (event.target !== event.currentTarget) return;
		if (event.propertyName !== 'opacity') return;
		if (!reveal.opened) return;
		unlockScroll();
	}

	function handleOpen() {
		if (guard) return;
		guard = true;

		// Mark the reveal before the decorative work. Svelte flushes the DOM in a
		// microtask after this handler, so the phase changes below land with it;
		// only the confetti setup is deferred, keeping its canvas out of that
		// first paint.
		openInvite();

		if (withMusic) void ambience.play();

		if (celebrationState.kind !== 'none') burst += 1;

		if (reduced) {
			phase = 'leaving';
			goneAt = timings.fade + 40;
			timers.push(setTimeout(() => (phase = 'gone'), goneAt));
			timers.push(setTimeout(unlockScroll, scrollFallbackAt));
			return;
		}

		phase = 'breaking';
		const flapAt = timings.flapDelay;
		const letterAt = flapAt + timings.flap;
		const leavingAt = letterAt + timings.letter + timings.hold;
		goneAt = leavingAt + timings.fade + 80;

		timers.push(setTimeout(() => (phase = 'flap'), flapAt));
		timers.push(setTimeout(() => (phase = 'letter'), letterAt));
		timers.push(setTimeout(() => (phase = 'leaving'), leavingAt));
		timers.push(setTimeout(() => (phase = 'gone'), goneAt));
		timers.push(setTimeout(unlockScroll, scrollFallbackAt));
	}

	$effect(() => {
		if (!browser) return;
		const locked = !scrolling;
		document.body.style.overflow = locked ? 'hidden' : '';
		return () => {
			document.body.style.overflow = '';
		};
	});
</script>

<div class="contents">
	<div
		data-reveal
		inert={!reveal.opened}
		ontransitionend={handleContentTransitionEnd}
		class="transition-[opacity,transform] ease-luxury
		       motion-reduce:transition-none
		       {reveal.opened
			? 'opacity-100'
			: 'pointer-events-none scale-[0.985] opacity-0'}"
		style="transition-duration: {timings.contentFade}ms;
		       transition-delay: {timings.content}ms;
		       --sprig-delay: {sprigSettled ? 0 : sprigDelay}ms;
		       --sprig-duration: {timings.sprigFade}ms;
		       --sprig-stagger: {timings.sprigStagger}ms"
	>
		{@render children?.()}
	</div>

	<div
		data-envelope
		aria-hidden={dismissed}
		inert={dismissed}
		class="fixed inset-0 z-50 overflow-hidden
		       {dismissed ? 'pointer-events-none invisible' : ''}"
		style="padding-top: env(safe-area-inset-top)"
		role="dialog"
		aria-modal="true"
		aria-label="Wedding invitation — press the seal to open"
	>
		<div
			class="scene absolute inset-0"
			class:is-leaving={leaving}
			class:low-end={lowEnd}
			style="--flap-duration: {timings.flap}ms; --letter-duration: {timings.letter}ms;
			       --leave-duration: {timings.fade}ms; --seal-exit: {timings.sealExit}ms"
		>
			<div class="paper absolute inset-0" aria-hidden="true"></div>

			<div class="folds absolute inset-0">
				<div class="envelope" data-card data-phase={phase}>
					<div class="env-back" aria-hidden="true"></div>

					<div class="letter" aria-hidden="true">
						<p
							class="font-body text-[0.5625rem] font-medium tracking-[0.34em] text-gold-deep uppercase sm:text-[0.625rem]"
						>
							{monogram}
						</p>
						<p
							class="mt-2 font-display text-[clamp(1.35rem,6.5vw,2.2rem)] leading-tight font-light italic text-ink"
						>
							{wedding.names}
						</p>
						<Ornament class="my-3 scale-90 sm:my-4" />
						<p
							class="font-body text-[0.5625rem] font-medium tracking-[0.26em] text-ink/60 uppercase sm:text-[0.625rem]"
						>
							{wedding.dateLabel}
						</p>
					</div>

					<div class="pocket-wrap" aria-hidden="true">
						<div class="pocket pocket-bottom"></div>
						<div class="pocket pocket-left"></div>
						<div class="pocket pocket-right"></div>
					</div>

					<div class="flap-wrap" aria-hidden="true">
						<div class="flap">
							<div class="flap-face flap-front"></div>
							<div class="flap-face flap-liner"></div>
						</div>
					</div>

					<button
						bind:this={sealEl}
						type="button"
						onclick={handleOpen}
						disabled={breaking}
						aria-label="Open the invitation"
						class="seal group cursor-pointer disabled:cursor-default"
					>
						<img
							src="/seal.svg"
							alt=""
							aria-hidden="true"
							fetchpriority="high"
							class="seal-wax"
						/>
					</button>

					<div class="seal-fx">
						<CelebrationFx
							kind={celebrationState.kind}
							tier={celebrationState.tier}
							scale={celebrationState.scale}
							{burst}
						/>
					</div>
				</div>
			</div>

			{#if !lowEnd}
				<div class="glaze absolute inset-0" aria-hidden="true"></div>
			{/if}

			<p
				class="hint absolute bottom-[7%] left-1/2 z-10 -translate-x-1/2 font-body text-[0.625rem] font-medium
				       tracking-[0.3em] whitespace-nowrap text-gold-deep uppercase animate-breathe
				       transition-opacity duration-500 ease-luxury
				       {breaking ? 'opacity-0' : 'opacity-100'}"
			>
				{hint}
			</p>
		</div>
	</div>
</div>

{#if reveal.opened && withMusic}
	<MusicToggle />
{/if}

<style>
	.scene {
		--paper: #17446d;
		--apex: 47%;
		--radius: 10px;

		/* The envelope's proportions, and the single knob that changes them. */
		--shape: 0.72;
		--env-h: 640px;
		--perspective: 1400px;

		/* rem so the portrait-tablet root scale also grows the envelope. */
		--column: min(86vw, 60svh, 28.75rem);
		transition:
			opacity var(--leave-duration, 520ms) var(--ease-luxury, cubic-bezier(0.22, 1, 0.36, 1)),
			transform var(--leave-duration, 520ms) var(--ease-luxury, cubic-bezier(0.22, 1, 0.36, 1));
	}

	/*
	 * On a desktop the envelope turns on its side. A 3:2 card reads as a real
	 * landscape envelope, and a width-driven column leaves it marooned in the
	 * middle of a wide screen, so size it from height instead. 70vw guards a
	 * short-but-wide window, where height stops being the binding constraint.
	 */
	@media (min-width: 1280px) {
		.scene {
			--shape: 1.5;
			--env-h: min(58svh, 640px);
			--column: min(calc(var(--env-h) * var(--shape)), 1000px, 70vw);
			--perspective: calc(var(--column) * 3);
			--radius: 14px;
		}
	}

	.scene.low-end .env-back::before,
	.scene.low-end .pocket::before,
	.scene.low-end .flap-front::before,
	.scene.low-end .flap-liner::before,
	.scene.low-end .env-back::after,
	.scene.low-end .pocket::after,
	.scene.low-end .flap-front::after,
	.scene.low-end .flap-liner::after {
		background-image: none;
	}

	.scene.is-leaving {
		opacity: 0;
		transform: translateY(14px) scale(0.99);
	}

	.paper {
		z-index: 0;
		background: var(--paper);
		pointer-events: none;
	}

	.glaze {
		z-index: 3;
		background:
			radial-gradient(58% 42% at 20% 15%, rgb(255 255 255 / 0.5), transparent 62%),
			radial-gradient(52% 48% at 84% 82%, rgb(140 152 162 / 0.22), transparent 66%),
			radial-gradient(130% 95% at 50% 44%, transparent 50%, rgb(62 72 84 / 0.14));
		pointer-events: none;
	}

	.folds {
		z-index: 2;
		display: grid;
		place-items: center;
		padding: 6%;
	}

	.envelope {
		position: relative;
		width: var(--column);
		aspect-ratio: var(--shape);
		border-radius: var(--radius);
		/* Shared by the seal and its celebration so the burst stays anchored. */
		--seal-w: clamp(5.5rem, 24%, 8rem);
	}

	.env-back {
		position: absolute;
		inset: 0;
		z-index: 0;
		border-radius: var(--radius);
		background: linear-gradient(160deg, #d3d9dd, #c8d0d6);
		box-shadow: var(--shadow-luxe, 0 18px 40px -20px rgb(116 131 143 / 0.45));
	}

	.letter {
		position: absolute;
		left: 9%;
		right: 9%;
		top: 12%;
		height: 74%;
		z-index: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		/* Percentage padding resolves against width, which the portrait envelope
		   has little of and the landscape one has in abundance. See below. */
		padding: 9% 6% 6%;
		text-align: center;
		background: linear-gradient(to bottom, #f6f1e9, #f2ebe3 55%);
		border: 1px solid rgb(255 255 255 / 0.7);
		border-radius: 6px;
		box-shadow: 0 2px 6px rgb(62 72 84 / 0.14);
		pointer-events: none;
		/*
		 * Box-shadow is a paint property, so easing it for the full rise
		 * re-rasterised the letter every frame. A 1ms transition behind the
		 * same 80ms delay lands the larger shadow as the letter starts moving,
		 * rather than while it is still sitting in the envelope.
		 */
		transition:
			transform var(--letter-duration, 900ms) var(--ease-luxury, cubic-bezier(0.22, 1, 0.36, 1))
				80ms,
			box-shadow 1ms linear 80ms;
		will-change: transform;
	}

	.envelope[data-phase='letter'] .letter,
	.envelope[data-phase='leaving'] .letter,
	.envelope[data-phase='gone'] .letter {
		transform: translateY(-58%) rotate(-1.5deg);
		box-shadow: 0 26px 42px -18px rgb(62 72 84 / 0.42);
	}

	.pocket-wrap {
		position: absolute;
		inset: 0;
		z-index: 2;
		overflow: hidden;
		border-radius: var(--radius);
		pointer-events: none;
	}

	.pocket {
		position: absolute;
		inset: 0;
	}

	.pocket-left {
		clip-path: polygon(0 0, 50% var(--apex), 0 100%);
		background: linear-gradient(105deg, #e0e4e7, #d7dde1 70%);
	}

	.pocket-right {
		clip-path: polygon(100% 0, 50% var(--apex), 100% 100%);
		background: linear-gradient(255deg, #dce1e4, #d3dade 70%);
	}

	.pocket-bottom {
		clip-path: polygon(0 100%, 50% var(--apex), 100% 100%);
		background: linear-gradient(to top, #ccd4da, #d7dde2 90%);
	}

	/*
	 * The seam shadows belong to the sealed envelope. A filtered pocket is a
	 * composited layer, and while the letter rises the browser re-blends those
	 * layers every frame: at 6x CPU throttle, dropping the filter cut DrawFrame
	 * by about 400ms in the letter phase and removed almost every >8ms frame.
	 * Keep the shadow while the seal is breaking, then drop it as the flap
	 * starts moving, where the motion hides the change.
	 */
	.envelope[data-phase='closed'] .pocket-left,
	.envelope[data-phase='breaking'] .pocket-left {
		filter: drop-shadow(3px 5px 5px rgb(62 72 84 / 0.2));
	}

	.envelope[data-phase='closed'] .pocket-right,
	.envelope[data-phase='breaking'] .pocket-right {
		filter: drop-shadow(3px 5px 5px rgb(62 72 84 / 0.2));
	}

	.flap-wrap {
		position: absolute;
		inset: 0;
		z-index: 3;
		/* Scales with the envelope at the desktop breakpoint; a fixed distance
		   over a much wider flap foreshortens hard at the edges. */
		perspective: var(--perspective);
		pointer-events: none;
	}

	.envelope[data-phase='letter'] .flap-wrap,
	.envelope[data-phase='leaving'] .flap-wrap,
	.envelope[data-phase='gone'] .flap-wrap {
		z-index: 0;
	}

	.flap {
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		height: var(--apex);
		clip-path: inset(0 round var(--radius) var(--radius) 0 0);
		transform-origin: 50% 0%;
		transform-style: preserve-3d;
		pointer-events: none;
		will-change: transform;
	}

	.flap-face {
		position: absolute;
		inset: 0;
		clip-path: polygon(0 0, 100% 0, 50% 100%);
		backface-visibility: hidden;
		-webkit-backface-visibility: hidden;
	}

	.flap-front {
		background: linear-gradient(168deg, #e6eaec, #d9dfe3);
		filter: drop-shadow(4px 7px 6px rgb(62 72 84 / 0.18));
	}

	.flap-liner {
		transform: rotateX(180deg);
		background: linear-gradient(to top, #c9d1d7, #dee4e8 70%);
		filter: drop-shadow(-4px 6px 5px rgb(62 72 84 / 0.18));
	}

	.envelope[data-phase='flap'] .flap,
	.envelope[data-phase='letter'] .flap,
	.envelope[data-phase='leaving'] .flap,
	.envelope[data-phase='gone'] .flap {
		animation: flap-open var(--flap-duration, 820ms) var(--ease-silk, cubic-bezier(0.65, 0, 0.35, 1))
			forwards;
	}

	@keyframes flap-open {
		0% {
			transform: rotateX(0deg);
		}
		100% {
			transform: rotateX(-180deg);
		}
	}

	.env-back::before,
	.env-back::after,
	.pocket::before,
	.pocket::after,
	.flap-front::before,
	.flap-front::after,
	.flap-liner::before,
	.flap-liner::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		background-repeat: repeat;
		background-size: 140px 140px;
		pointer-events: none;
	}

	/* The flap faces turn over, so their texture needs a back face. */
	.flap-front::before,
	.flap-front::after,
	.flap-liner::before,
	.flap-liner::after {
		backface-visibility: hidden;
		-webkit-backface-visibility: hidden;
	}

	.env-back::before,
	.pocket::before,
	.flap-front::before,
	.flap-liner::before {
		background-image: url('/lace.svg');
		opacity: 0.11;
		translate: 1px 1.1px;
	}

	/*
	 * A white copy of the lace, rather than `filter: brightness(0) invert(1)`.
	 * A filtered pseudo-element is its own render surface; the pockets and back
	 * then stay on the same layer as the envelope instead of three each.
	 * Regenerate lace-light.svg by replacing #000 with #fff in lace.svg.
	 */
	.env-back::after,
	.pocket::after,
	.flap-front::after,
	.flap-liner::after {
		background-image: url('/lace-light.svg');
		opacity: 0.15;
		translate: -0.9px -1px;
	}

	.seal {
		position: absolute;
		left: 50%;
		top: var(--apex);
		translate: -50% -50%;
		z-index: 5;

		/* 24% of the portrait envelope's width. The landscape envelope is far
		   wider, so this would clamp to its cap and the seal would shrink from
		   a quarter of the envelope to a sixth of it. Key it to height there
		   instead, which is what sizes the envelope at that breakpoint. */
		width: var(--seal-w);
		aspect-ratio: 432 / 446;
		border-radius: 9999px;
		transition:
			transform var(--seal-exit, 420ms) var(--ease-luxury, cubic-bezier(0.22, 1, 0.36, 1)),
			opacity var(--seal-exit, 420ms) ease-out;
	}

	/* Same box as the seal, so the bloom and shards originate on the wax. */
	.seal-fx {
		position: absolute;
		left: 50%;
		top: var(--apex);
		translate: -50% -50%;
		z-index: 6;
		width: var(--seal-w);
		aspect-ratio: 432 / 446;
		pointer-events: none;
	}

	.seal-wax {
		display: block;
		width: 100%;
		filter:
			drop-shadow(7px 13px 14px rgb(62 72 84 / 0.3))
			drop-shadow(1px 2px 2px rgb(62 72 84 / 0.18));
	}

	.seal::after {
		content: '';
		position: absolute;
		inset: 4%;
		border-radius: 9999px;
		box-shadow: 0 0 26px 10px rgb(116 131 143 / 0.32);
		opacity: 0;
		transition: opacity 240ms ease-out;
	}

	.seal:hover:not(:disabled) {
		transform: translateY(-2px) scale(1.025);
	}
	.seal:active:not(:disabled) {
		transform: translateY(0) scale(0.985);
	}
	.seal:focus-visible {
		outline: none;
	}
	.seal:focus-visible::after {
		opacity: 1;
	}

	.seal:disabled {
		transform: translateY(-30px) rotate(-7deg) scale(1.14);
		opacity: 0;
	}

	/*
	 * The rest of the landscape sizing. These have to come after the rules above
	 * rather than sit beside the `.scene` override: they target the same
	 * specificity, so source order decides, and Svelte scopes styles without
	 * reordering them.
	 */
	@media (min-width: 1280px) {
		/* 0.28 of the envelope's height holds a constant 18.7% of its width
		   (0.28 / 1.5), so the seal keeps its weight on the apex at any size
		   instead of clamping to its portrait cap. */
		.envelope {
			--seal-w: min(calc(var(--env-h) * 0.28), 176px);
		}

		/* Sized off height so the letter and its padding scale together. The
		   percentage above resolves against a width that has grown by 70%,
		   which would eat the height the now-shorter box no longer has. */
		.letter {
			padding: 5svh 7svh;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.scene {
			transition-duration: 240ms;
		}
		.flap {
			animation: none !important;
		}
		.letter {
			transition-duration: 240ms, 1ms;
			transition-delay: 0ms;
		}
		.flap-wrap {
			animation: none !important;
		}
		.seal {
			transition-duration: 240ms;
		}
		/*
		 * Reduced motion skips `flap` and jumps to `leaving`, so keep the seam
		 * shadows through the scene fade instead of snapping them off at the click.
		 */
		.envelope[data-phase='leaving'] .pocket-left,
		.envelope[data-phase='leaving'] .pocket-right {
			filter: drop-shadow(3px 5px 5px rgb(62 72 84 / 0.2));
		}
	}
</style>
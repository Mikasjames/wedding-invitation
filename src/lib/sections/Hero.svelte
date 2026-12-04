<script lang="ts">
	import Ornament from '$lib/components/Ornament.svelte';
	import Sprig from '$lib/components/Sprig.svelte';
	import { countdown, countdownSentence, hasStarted } from '$lib/lib/countdown';
	import { isLowEnd } from '$lib/lib/device';
	import { wedding } from '$lib/lib/wedding';
	import { reveal } from '$lib/state/reveal.svelte';
	import { onMount } from 'svelte';

	let sprigLayer = $state<HTMLDivElement | null>(null);
	let lowEnd = $state(false);

	/** A handful of slow, low-opacity motes. Enough to catch the eye, not
	 *  enough to compete with the names. Skipped on constrained hardware. */
	const MOTES = [
		{ left: 16, top: 24, size: 3, duration: 13, delay: 0, x: 8, y: -16 },
		{ left: 28, top: 58, size: 2, duration: 16, delay: 1.4, x: -10, y: -12 },
		{ left: 44, top: 18, size: 2, duration: 12, delay: 2.2, x: 6, y: -18 },
		{ left: 62, top: 34, size: 3, duration: 15, delay: 0.8, x: -8, y: -14 },
		{ left: 76, top: 62, size: 2, duration: 17, delay: 2.8, x: 10, y: -10 },
		{ left: 86, top: 28, size: 2, duration: 14, delay: 1.9, x: -6, y: -16 },
		{ left: 36, top: 78, size: 2, duration: 18, delay: 3.4, x: 8, y: -12 }
	];

	// The page is prerendered, so a `Date.now()` read during render would bake
	// the gap into the static HTML and freeze it there for every guest who
	// never runs the client bundle. Read the clock on mount instead and show
	// the digits only once they mean something.
	let now = $state(0);

	onMount(() => {
		now = Date.now();
		lowEnd = isLowEnd();

		const id = setInterval(() => {
			now = Date.now();
			if (hasStarted(wedding.start, new Date(now))) clearInterval(id);
		}, 60_000);

		const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		let raf = 0;
		let ticking = false;
		const update = () => {
			ticking = false;
			if (!sprigLayer || reduced) return;
			const y = Math.min(window.scrollY, window.innerHeight);
			const offset = y * 0.18;
			sprigLayer.style.transform = `translate3d(0, ${offset}px, 0)`;
		};
		const onScroll = () => {
			if (ticking) return;
			ticking = true;
			raf = requestAnimationFrame(update);
		};
		if (!reduced) window.addEventListener('scroll', onScroll, { passive: true });

		return () => {
			clearInterval(id);
			if (!reduced) window.removeEventListener('scroll', onScroll);
			if (raf) cancelAnimationFrame(raf);
		};
	});

	const started = $derived(now > 0 && hasStarted(wedding.start, new Date(now)));
	const units = $derived(countdown(wedding.start, new Date(now)));
</script>

<section class="relative grid min-h-[100svh] place-items-center overflow-hidden px-6 py-24">
	<div
		class="pointer-events-none absolute inset-0 -z-10"
		style="background:
			radial-gradient(80% 55% at 50% 0%, rgb(212 175 55 / 0.09), transparent 70%),
			radial-gradient(60% 50% at 50% 100%, rgb(234 211 203 / 0.35), transparent 70%)"
		aria-hidden="true"
	></div>

	{#if !lowEnd}
		<div class="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
			{#each MOTES as mote, i (i)}
				<span
					class="mote"
					style="left: {mote.left}%; top: {mote.top}%; width: {mote.size}px; height: {mote.size}px;
					       --duration: {mote.duration}s; --delay: {mote.delay}s;
					       --drift-x: {mote.x}px; --drift-y: {mote.y}px"
				></span>
			{/each}
		</div>
	{/if}

	<!--
		Full-bleed watermarks, deliberately. Both plants span the whole hero and sit
		behind the type, which is the look: the botanical work reads as a wash under
		the words rather than a decoration competing with them at the corners.

		THE `w-*` CLASSES ARE NOT INERT, and the boundary between them and `w-full`
		is the whole subtlety here. `w-[60%]` and `w-[46%]` are *base* utilities, in
		the same Tailwind layer as the `w-full` inside Sprig, so `w-full` wins and the
		plants are full-bleed below `sm:`. The `sm:` and `lg:` ones are variants,
		which Tailwind emits in later media blocks, and they *do* apply. So the
		realised width is: full-bleed under 640px, 52%/40% from `sm`, 46%/36% at `lg`.

		That leaves a gap. Between roughly 520px and the `sm:` breakpoint the plants
		are still full-bleed, so their heights scale with the viewport while the
		hero's height does not — and they grow into each other. With these two ratios
		they meet once the viewport is wider than about 0.555 of its height, which
		is nothing at 375 × 812 and plenty at 600 × 900.

		`min-[520px]:max-w-*` closes it. `max-w-*` is a different property, so it
		always applies, and at the `sm:` and `lg:` values it changes nothing:
		`max-w-[52%]` permits the 52% that `sm:` sets and the 46% that `lg:` sets.
		So this caps exactly the band it names and leaves every other width pixel
		for pixel as it was.
	-->
	<div
		bind:this={sprigLayer}
		class="pointer-events-none absolute inset-0 z-0 will-change-transform"
		class:is-revealed={reveal.opened}
		aria-hidden="true"
	>
		<Sprig
			src="/plants/plant_2.svg"
			ratio={659 / 641}
			from="top-right"
			class="absolute -top-[10%] -right-[11%] w-[60%] min-[520px]:max-w-[52%] [--sprig-opacity:0.55] sm:-top-[9%] sm:-right-[10%] sm:w-[52%] sm:[--sprig-opacity:1] lg:-right-[8%] lg:w-[46%]"
		/>
		<Sprig
			src="/plants/plant_1.svg"
			ratio={640 / 725}
			from="bottom-left"
			class="absolute -bottom-[7%] -left-[9%] w-[46%] min-[520px]:max-w-[40%] [--sprig-opacity:0.55] sm:-bottom-[7%] sm:-left-[8%] sm:w-[40%] sm:[--sprig-opacity:1] lg:w-[36%]"
		/>
	</div>

	<div class="relative z-10 flex max-w-md flex-col items-center text-center" data-hero-type>
		<p class="font-body text-[10px] font-medium tracking-[0.34em] text-gold-deep uppercase">
			Save the date
		</p>

		<h1 class="sr-only">{wedding.names}</h1>
		<div class="relative mt-6 w-[min(70vw,18rem)] max-w-full">
			<img
				src="/names.svg"
				alt=""
				aria-hidden="true"
				width={1372}
				height={1387}
				decoding="async"
				class="block h-auto w-full select-none"
			/>
			<div class="names-foil" aria-hidden="true"></div>
		</div>

		<Ornament class="my-8" />

		<p class="font-display text-xl tracking-[0.06em] text-bronze sm:text-2xl">
			{wedding.dateLabel}
		</p>
		<p class="mt-3 font-body text-[11px] font-medium tracking-[0.28em] text-bronze uppercase">
			{wedding.city}
		</p>
		{#if now > 0}
			{#if started}
				<p class="mt-10 font-display text-lg text-ink sm:text-xl">
					We did it — thank you for celebrating with us.
				</p>
			{:else}
				<!--
					Both countdowns carry `role="timer"`. Exactly one is in the
					accessibility tree at any width — the other is `display: none` —
					so a test or a screen reader never has to pick a breakpoint.
				-->
				<p
					class="mt-8 hidden font-body text-[11px] font-medium tracking-[0.28em] text-gold-deep uppercase lg:block"
					role="timer"
				>
					{#each units as unit, i (unit.label)}
						<span class="mx-2">{unit.value} {unit.label}</span>
						{#if i < units.length - 1}
							<span aria-hidden="true">·</span>
						{/if}
					{/each}
				</p>

				<div class="mt-10 flex items-center lg:hidden" role="timer">
					<span class="sr-only">{countdownSentence(units)} until we say I do.</span>

					{#each units as unit, i (unit.label)}
						<div class="flex w-[4.5rem] flex-col items-center" aria-hidden="true">
							<!--
								Lining figures, not the old-style ones the face defaults to.
								Those render 1 as a capital I, so a countdown of "119 days"
								reads as "II9 days" — a number nobody can trust at a glance.
							-->
							<span
								class="font-display text-3xl leading-none text-ink lining-nums tabular-nums sm:text-4xl"
							>
								{unit.value}
							</span>
							<span class="mt-2.5 font-body text-[9px] font-medium tracking-[0.28em] text-bronze uppercase">
								{unit.label}
							</span>
						</div>

						{#if i < units.length - 1}
							<span
								class="h-8 w-px shrink-0 bg-gradient-to-b from-transparent via-gold/35 to-transparent sm:h-10"
								aria-hidden="true"
							></span>
						{/if}
					{/each}
				</div>
			{/if}
		{/if}
	</div>
</section>

<style>
	.mote {
		position: absolute;
		border-radius: 9999px;
		background: var(--color-champagne-deep);
		opacity: 0.18;
		animation: mote-drift var(--duration) ease-in-out var(--delay) infinite;
	}

	@keyframes mote-drift {
		0%,
		100% {
			transform: translate3d(0, 0, 0);
			opacity: 0.12;
		}
		50% {
			transform: translate3d(var(--drift-x), var(--drift-y), 0);
			opacity: 0.42;
		}
	}

	/*
	 * A masked sheen, rather than recolouring names.svg: the artwork stays the
	 * single source of truth for the letterforms, and this only paints light
	 * across whatever the SVG covers.
	 */
	.names-foil {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background: linear-gradient(
			100deg,
			transparent 38%,
			rgb(255 250 242 / 0.95) 47%,
			rgb(221 201 180 / 0.9) 53%,
			transparent 62%
		);
		background-size: 250% 100%;
		-webkit-mask-image: url('/names.svg');
		mask-image: url('/names.svg');
		-webkit-mask-size: 100% 100%;
		mask-size: 100% 100%;
		-webkit-mask-repeat: no-repeat;
		mask-repeat: no-repeat;
		-webkit-mask-position: center;
		mask-position: center;
		mix-blend-mode: soft-light;
		animation: names-sheen 10s var(--ease-silk, cubic-bezier(0.65, 0, 0.35, 1)) infinite;
	}

	@keyframes names-sheen {
		from {
			background-position: 170% 0;
		}
		to {
			background-position: -70% 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.mote {
			animation: none;
			opacity: 0.18;
		}

		.names-foil {
			animation: none;
			opacity: 0;
		}
	}
</style>

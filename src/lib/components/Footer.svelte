<script lang="ts">
	import { wedding } from '$lib/lib/wedding';
	import { parallax } from '$lib/actions/parallax';
	import MonogramMedallion from './MonogramMedallion.svelte';
	import Ornament from './Ornament.svelte';
	import SectionEdge from './SectionEdge.svelte';
</script>

<!--
	The page had no closing beat: it simply stopped after the registry. This is
	the same paper-and-ink vocabulary turned over — slate stock, champagne type,
	one last monogram — so the scroll ends on a deliberate full stop.
-->
<footer
	class="relative flex min-h-[min(68svh,34rem)] flex-col items-center justify-center overflow-hidden bg-ink px-6 pt-20 text-ivory"
	style="padding-bottom: max(5rem, env(safe-area-inset-bottom))"
>
	<SectionEdge color="#cdc4bd" />

	<!--
		The plant artwork is a flat grey fill, which all but vanishes on the dark
		stock. Masking the shape and painting champagne through it keeps the
		linework but gives it enough warmth to read at a glance.

		Portrait tablets scale the root to 125%, so the rem caps grow with the
		content; the `portrait-tablet` width and cap bumps grow the botanicals to
		match the taller viewport.
	-->
	<div
		class="footer-plant -bottom-10 -left-8 w-[78%] max-w-[26rem] opacity-[0.28] will-change-[translate] sm:w-[64%] portrait-tablet:w-[80%] portrait-tablet:max-w-[30rem]"
		style="--plant: url('/plants/plant_3.svg'); --ratio: 745 / 647"
		use:parallax={{ speed: 90, max: 90 }}
		aria-hidden="true"
	></div>
	<div
		class="footer-plant -top-12 -right-8 hidden w-[54%] max-w-[20rem] -scale-x-100 opacity-[0.2] will-change-[translate] portrait-tablet:w-[68%] portrait-tablet:max-w-[25rem] sm:block"
		style="--plant: url('/plants/plant_1.svg'); --ratio: 640 / 725"
		use:parallax={{ speed: 55, max: 60 }}
		aria-hidden="true"
	></div>

	<div class="relative z-10 mx-auto flex max-w-md flex-col items-center text-center">
		<MonogramMedallion class="h-20 w-20 text-lg" tone="ivory" />

		<p class="mt-7 font-names text-[2.15rem] leading-none text-champagne">With love,</p>
		<p class="mt-2 font-display text-2xl tracking-[0.08em] text-ivory">{wedding.names}</p>

		<Ornament class="my-7" tone="ivory" />

		<p class="font-body text-[0.625rem] font-medium tracking-[0.34em] text-champagne/75 uppercase">
			{wedding.dateShort} · {wedding.city}
		</p>
	</div>
</footer>

<style>
	.footer-plant {
		position: absolute;
		z-index: 0;
		pointer-events: none;
		aspect-ratio: var(--ratio);
		background-color: var(--color-champagne);
		-webkit-mask-image: var(--plant);
		mask-image: var(--plant);
		-webkit-mask-repeat: no-repeat;
		mask-repeat: no-repeat;
		-webkit-mask-position: center;
		mask-position: center;
		-webkit-mask-size: 100% 100%;
		mask-size: 100% 100%;
		-webkit-mask-mode: alpha;
		mask-mode: alpha;
	}
</style>

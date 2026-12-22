<script lang="ts">
	import PhotoFrame from '$lib/components/PhotoFrame.svelte';
	import { scrollReveal } from '$lib/actions/scroll-reveal';
	import { wedding } from '$lib/lib/wedding';
</script>

<!--
	Continues Events' powder wash with two keepsakes in one diptych. From lg up
	the wide flower-garden interlude and the 4:5 garden portrait sit side by side
	at matching height, filling the wider container; below lg they stack, with the
	garden portrait centred rather than leaving half a row empty. Below sm the
	interlude crops to 4:5 on its right edge, keeping the couple in the full
	height of the frame and dropping only the blurred foreground on the left;
	from sm up the full 3:2 composition returns. The garden portrait is built as
	a centred 4:5 crop, so it needs no separate mobile derivative.
-->
<section class="relative overflow-hidden bg-powder/40 px-6 pt-0 pb-24">
	<div class="interlude-pair relative z-10 mx-auto w-full max-w-4xl lg:max-w-7xl">
		<div class="w-full" use:scrollReveal={{ variant: 'scale' }}>
			<PhotoFrame
				name="interlude"
				alt={wedding.photos.interludeAlt}
				sizes="(min-width: 968px) 872px, calc(100vw - 4.5rem)"
				mobileName="interlude-tall"
				mobileSizes="calc(100vw - 4.5rem)"
				imgClass="aspect-[4/5] w-full object-cover object-right sm:aspect-[3/2] sm:object-center"
				loading="lazy"
			/>
		</div>

		<div
			class="w-full max-w-md justify-self-center lg:max-w-none lg:justify-self-stretch"
			use:scrollReveal={{ variant: 'up' }}
		>
			<PhotoFrame
				name="garden"
				alt={wedding.photos.gardenAlt}
				sizes="(min-width: 1024px) 420px, (min-width: 44rem) and (max-width: 68rem) and (orientation: portrait) 528px, (min-width: 500px) 424px, calc(100vw - 4.5rem)"
				widths={[480, 720, 960, 1080]}
				width={1092}
				height={1365}
				imgClass="aspect-[4/5] w-full object-cover"
				loading="lazy"
				class="w-full"
			/>
		</div>
	</div>
</section>

<style>
	.interlude-pair {
		--pair-gap: 2rem;
		/* PhotoFrame's 0.75rem padding and 1px border, on both sides. */
		--frame-chrome: calc(2 * (0.75rem + 1px));
		display: grid;
		gap: var(--pair-gap);
	}

	@media (min-width: 64rem) {
		.interlude-pair {
			--pair-gap: 1.5rem;
			/*
			 * Match heights: a 3:2 image is 1.5 units wide per unit tall and a
			 * 4:5 image is 0.8, so the columns take 1.5/2.3 and 0.8/2.3 of the
			 * width left after the gap and both frames' chrome.
			 */
			grid-template-columns:
				calc((100% - var(--pair-gap) - 2 * var(--frame-chrome)) * 0.652174 + var(--frame-chrome))
				calc((100% - var(--pair-gap) - 2 * var(--frame-chrome)) * 0.347826 + var(--frame-chrome));
		}
	}
</style>

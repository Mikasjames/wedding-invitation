<script lang="ts">
	import PhotoFrame from '$lib/components/PhotoFrame.svelte';
	import SectionEdge from '$lib/components/SectionEdge.svelte';
	import { scrollReveal } from '$lib/actions/scroll-reveal';
	import { wedding } from '$lib/lib/wedding';
</script>

<!--
	The garden keepsake, now its own quiet beat between Attire and Rsvp rather
	than the second half of the Interlude diptych. A centred 4:5 portrait on a
	light champagne wash that bridges the cool Attire band into the warmer Rsvp,
	with the scalloped edge taking Attire's paper colour. The photo is built as a
	centre crop, so it needs no separate mobile derivative.
-->
<section class="relative overflow-hidden bg-champagne/20 px-6 py-24">
	<SectionEdge color="#dfd7d3" />

	<div
		class="relative z-10 mx-auto w-full max-w-md"
		use:scrollReveal={{ variant: 'up' }}
	>
		<PhotoFrame
			name="garden"
			alt={wedding.photos.gardenAlt}
			sizes="(min-width: 44rem) and (max-width: 68rem) and (orientation: portrait) 528px, (min-width: 500px) 424px, calc(100vw - 4.5rem)"
			widths={[480, 720, 960, 1080]}
			width={1092}
			height={1365}
			imgClass="aspect-[4/5] w-full object-cover"
			loading="lazy"
			class="w-full"
		/>
	</div>
</section>

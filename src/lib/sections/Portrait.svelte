<script lang="ts">
	import PhotoFrame from '$lib/components/PhotoFrame.svelte';
	import Ornament from '$lib/components/Ornament.svelte';
	import SectionEdge from '$lib/components/SectionEdge.svelte';
	import { scrollReveal } from '$lib/actions/scroll-reveal';
	import { wedding } from '$lib/lib/wedding';
</script>

<!--
	The first content beat after the typographic hero. A powder wash and
	scalloped top edge separate it from the ivory hero so the framed portrait
	reads as its own chapter rather than something tacked onto the hero.
	It is eager with low priority so it is decoded by the time the envelope
	opens without competing with the preloaded seal or webfonts.
-->
<section class="relative overflow-hidden bg-powder/20 px-6 pt-24 pb-12">
	<SectionEdge color="#ebded5" />

	<div
		class="relative z-10 mx-auto flex w-full max-w-md flex-col items-center text-center"
		use:scrollReveal={{ variant: 'up' }}
	>
		<p class="font-body text-[0.625rem] font-medium tracking-[0.34em] text-gold-deep uppercase">
			{wedding.photos.portraitLabel}
		</p>
		<Ornament class="my-6" reveal />

		<PhotoFrame
			name="portrait"
			alt={wedding.photos.portraitAlt}
			sizes="(min-width: 44rem) and (max-width: 68rem) and (orientation: portrait) 528px, (min-width: 500px) 424px, calc(100vw - 4.5rem)"
			imgClass="aspect-[3/2] w-full object-cover"
			loading="eager"
			fetchpriority="low"
			class="w-full"
		/>
	</div>
</section>

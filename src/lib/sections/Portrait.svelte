<script lang="ts">
	import PhotoFrame from '$lib/components/PhotoFrame.svelte';
	import Ornament from '$lib/components/Ornament.svelte';
	import { scrollReveal } from '$lib/actions/scroll-reveal';
	import { wedding } from '$lib/lib/wedding';
</script>

<!--
	The first content beat after the typographic hero: the close-up portrait in
	a paper mat. It is eager with low priority so it is decoded by the time the
	envelope opens without competing with the preloaded seal or webfonts, and it
	stays lazy-safe because it sits just below the hero on most screens.
-->
<section class="relative overflow-hidden bg-ivory px-6 pt-0 pb-12 sm:pt-4">
	<div class="relative z-10 mx-auto w-full max-w-md" use:scrollReveal={{ variant: 'up' }}>
		<PhotoFrame
			name="portrait"
			alt={wedding.photos.portraitAlt}
			sizes="(min-width: 500px) 424px, calc(100vw - 4.5rem)"
			imgClass="aspect-[3/2] w-full object-cover"
			loading="eager"
			fetchpriority="low"
		>
			{#snippet caption()}
				<Ornament class="mb-3" reveal />
				<p class="font-body text-[10px] font-medium tracking-[0.34em] text-gold-deep uppercase">
					{wedding.photos.portraitLabel}
				</p>
			{/snippet}
		</PhotoFrame>
	</div>
</section>

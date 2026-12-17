<script lang="ts">
	import PhotoFrame from '$lib/components/PhotoFrame.svelte';
	import { scrollReveal } from '$lib/actions/scroll-reveal';
	import { wedding } from '$lib/lib/wedding';
</script>

<!--
	Continues Events' powder wash with the cinematic second portrait. Below sm
	the image crops to 4:5 on its right edge, keeping the couple in the full
	height of the frame and dropping only the blurred foreground on the left;
	from sm up the full 3:2 composition returns.
-->
<section class="relative overflow-hidden bg-powder/40 px-6 pt-0 pb-24">
	<div class="relative z-10 mx-auto w-full max-w-4xl" use:scrollReveal={{ variant: 'scale' }}>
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
</section>

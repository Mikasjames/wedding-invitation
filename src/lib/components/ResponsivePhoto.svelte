<script lang="ts">
	interface Props {
		/** Basename under /images/photos/ — `portrait` or `interlude`. */
		name: string;
		alt: string;
		sizes: string;
		/** Keep in step with the widths built by artwork/build-photos.mjs. */
		widths?: number[];
		loading?: 'eager' | 'lazy';
		fetchpriority?: 'high' | 'low' | 'auto';
		class?: string;
	}

	let {
		name,
		alt,
		sizes,
		widths = [480, 960, 1440, 2048],
		loading = 'lazy',
		fetchpriority = 'auto',
		class: className = ''
	}: Props = $props();

	const srcset = (ext: string) =>
		widths.map((width) => `/images/photos/${name}-${width}.${ext} ${width}w`).join(', ');
</script>

<picture>
	<source type="image/avif" srcset={srcset('avif')} {sizes} />
	<source type="image/webp" srcset={srcset('webp')} {sizes} />
	<img
		src="/images/photos/{name}-960.jpg"
		srcset={srcset('jpg')}
		{sizes}
		{alt}
		width="2048"
		height="1365"
		{loading}
		{fetchpriority}
		decoding="async"
		class="photo-grade block {className}"
	/>
</picture>

<style>
	/*
	 * Pulls the vivid garden greens and reds toward the invitation's muted
	 * ivory / dusty-blue palette without turning skin waxy. The fixed grain
	 * layer above the invitation finishes the paper-stock match.
	 */
	.photo-grade {
		filter: saturate(0.88) sepia(0.04) contrast(0.96) brightness(1.02);
	}
</style>

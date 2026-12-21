<script lang="ts">
	interface Props {
		/** Basename under /images/photos/ — `portrait`, `interlude` or `garden`. */
		name: string;
		alt: string;
		sizes: string;
		/** Keep in step with the widths built by artwork/build-photos.mjs. */
		widths?: number[];
		/**
		 * Optional pre-cropped set served below the `sm` breakpoint (640px).
		 * Keep its name and widths in step with `TALL` in build-photos.mjs.
		 */
		mobileName?: string;
		mobileSizes?: string;
		mobileWidths?: number[];
		/** Intrinsic dimensions of the full (or only) set, for layout reserve. */
		width?: number;
		height?: number;
		loading?: 'eager' | 'lazy';
		fetchpriority?: 'high' | 'low' | 'auto';
		class?: string;
	}

	let {
		name,
		alt,
		sizes,
		widths = [480, 960, 1440, 2048],
		mobileName,
		mobileSizes = '',
		mobileWidths = [480, 720, 960, 1080],
		width = 2048,
		height = 1365,
		loading = 'lazy',
		fetchpriority = 'auto',
		class: className = ''
	}: Props = $props();

	const srcset = (photoName: string, photoWidths: number[], ext: string) =>
		photoWidths
			.map((width) => `/images/photos/${photoName}-${width}.${ext} ${width}w`)
			.join(', ');
</script>

<picture>
	{#if mobileName}
		<source
			media="(max-width: 639px)"
			type="image/avif"
			srcset={srcset(mobileName, mobileWidths, 'avif')}
			sizes={mobileSizes || sizes}
		/>
		<source
			media="(max-width: 639px)"
			type="image/webp"
			srcset={srcset(mobileName, mobileWidths, 'webp')}
			sizes={mobileSizes || sizes}
		/>
		<source
			media="(max-width: 639px)"
			type="image/jpeg"
			srcset={srcset(mobileName, mobileWidths, 'jpg')}
			sizes={mobileSizes || sizes}
		/>
	{/if}
	<source type="image/avif" srcset={srcset(name, widths, 'avif')} {sizes} />
	<source type="image/webp" srcset={srcset(name, widths, 'webp')} {sizes} />
	<img
		src="/images/photos/{name}-960.jpg"
		srcset={srcset(name, widths, 'jpg')}
		{sizes}
		{alt}
		{width}
		{height}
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

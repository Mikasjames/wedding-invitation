<script lang="ts">
	import type { Snippet } from 'svelte';
	import ResponsivePhoto from './ResponsivePhoto.svelte';

	interface Props {
		name: string;
		alt: string;
		sizes: string;
		/** Available derivative widths; defaults to ResponsivePhoto's 3:2 set. */
		widths?: number[];
		/** Full class string for the <img>; callers own the crop/aspect ratio. */
		imgClass: string;
		/** Optional mobile-only derivative (see ResponsivePhoto). */
		mobileName?: string;
		mobileSizes?: string;
		/** Intrinsic dimensions of the photo set (defaults to 2048x1365). */
		width?: number;
		height?: number;
		loading?: 'eager' | 'lazy';
		fetchpriority?: 'high' | 'low' | 'auto';
		class?: string;
		caption?: Snippet;
	}

	let {
		name,
		alt,
		sizes,
		widths,
		imgClass,
		mobileName,
		mobileSizes,
		width,
		height,
		loading = 'lazy',
		fetchpriority = 'auto',
		class: className = '',
		caption
	}: Props = $props();
</script>

<figure class="photo-mat {className}">
	<div class="photo-window">
		<ResponsivePhoto
			{name}
			{alt}
			{sizes}
			{widths}
			{mobileName}
			{mobileSizes}
			{width}
			{height}
			{loading}
			{fetchpriority}
			class={imgClass}
		/>
		<span class="photo-wash" aria-hidden="true"></span>
	</div>
	{#if caption}
		<figcaption class="mt-6 flex flex-col items-center">
			{@render caption()}
		</figcaption>
	{/if}
</figure>

<style>
	.photo-mat {
		padding: 0.75rem;
		background: #f4ece5;
		border: 1px solid rgb(116 131 143 / 0.24);
		box-shadow: var(--shadow-luxe);
	}

	.photo-window {
		position: relative;
		overflow: hidden;
		background: rgb(62 72 84 / 0.06);
	}

	/* A hairline frame inside the mat, and a warm wash so the photo reads as
	   printed on the same stock as the rest of the invitation. */
	.photo-window::after {
		content: '';
		position: absolute;
		inset: 0;
		pointer-events: none;
		border: 1px solid rgb(205 181 155 / 0.55);
		box-shadow: inset 0 0 0 1px rgb(255 250 242 / 0.18);
	}

	.photo-wash {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background: linear-gradient(
			155deg,
			rgb(235 222 213 / 0.12),
			transparent 42%,
			rgb(62 72 84 / 0.12)
		);
		mix-blend-mode: soft-light;
	}
</style>

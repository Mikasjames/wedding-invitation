<script lang="ts">
	interface Props {
		class?: string;
		/** Expand the rules when an ancestor gains `.revealed`. */
		reveal?: boolean;
		/** `ivory` is for the dark closing footer. */
		tone?: 'ink' | 'ivory';
	}

	let { class: className = '', reveal = false, tone = 'ink' }: Props = $props();
</script>

<div
	class="flex items-center justify-center gap-3 {reveal ? 'ornament--reveal' : ''} {className}"
	aria-hidden="true"
>
	<span
		class="ornament-line h-px w-10 bg-gradient-to-r from-transparent {tone === 'ivory'
			? 'to-champagne/60'
			: 'to-gold/50'}"
	></span>
	<svg
		viewBox="0 0 12 12"
		class="h-2 w-2 {tone === 'ivory' ? 'text-champagne' : 'text-gold'}"
		fill="currentColor"
	>
		<path d="M6 0l1.4 4.6L12 6l-4.6 1.4L6 12l-1.4-4.6L0 6l4.6-1.4L6 0Z" />
	</svg>
	<span
		class="ornament-line h-px w-10 bg-gradient-to-l from-transparent {tone === 'ivory'
			? 'to-champagne/60'
			: 'to-gold/50'}"
	></span>
</div>

<style>
	.ornament--reveal .ornament-line {
		transform: scaleX(0);
		transition: transform 900ms var(--ease-luxury, cubic-bezier(0.22, 1, 0.36, 1)) 140ms;
	}

	:global(.revealed) .ornament--reveal .ornament-line {
		transform: scaleX(1);
	}

	@media (prefers-reduced-motion: reduce) {
		.ornament--reveal .ornament-line,
		:global(.revealed) .ornament--reveal .ornament-line {
			transform: none;
			transition: none;
		}
	}
</style>

<script lang="ts">
	interface Props {
		class?: string;
		/** Colour of the paper above the seam. Defaults to the page ivory. */
		color?: string;
	}

	let { class: className = '', color = 'var(--color-ivory)' }: Props = $props();
</script>

<!--
	A scalloped strip that reads as the previous section's paper edge. The
	notches are transparent rather than painted, so the tint of the section it
	sits on shows through and the seam stays soft at any width. A faint ink
	drop-shadow follows the gradient's alpha mask, giving the die-cut scallop
	definition even where the two washes are nearly the same tone.
-->
<div class="section-edge {className}" style:--edge-color={color} aria-hidden="true"></div>

<style>
	.section-edge {
		position: absolute;
		inset-inline: 0;
		top: 0;
		z-index: 5;
		/* rem so the portrait-tablet root scale enlarges the scallop too. */
		height: 0.6875rem;
		pointer-events: none;
		background-image: radial-gradient(
			circle at 50% 100%,
			transparent 0 0.4375rem,
			var(--edge-color) 0.46875rem
		);
		background-size: 1.3125rem 0.6875rem;
		background-repeat: repeat-x;
		/* Ink (#3e4854); rem so the portrait-tablet scale enlarges it too. */
		filter: drop-shadow(0 0.0625rem 0.125rem rgb(62 72 84 / 0.18));
	}
</style>

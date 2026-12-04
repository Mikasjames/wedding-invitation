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
	sits on shows through and the seam stays soft at any width.
-->
<div class="section-edge {className}" style:--edge-color={color} aria-hidden="true"></div>

<style>
	.section-edge {
		position: absolute;
		inset-inline: 0;
		top: 0;
		z-index: 5;
		height: 11px;
		pointer-events: none;
		background-image: radial-gradient(
			circle at 50% 100%,
			transparent 0 7px,
			var(--edge-color) 7.5px
		);
		background-size: 21px 11px;
		background-repeat: repeat-x;
	}
</style>

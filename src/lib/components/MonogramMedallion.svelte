<script lang="ts">
	interface Props {
		class?: string;
		label?: string;
		/** `ivory` is for the dark closing footer. */
		tone?: 'ink' | 'ivory';
	}

	let { class: className = '', label = 'M & L', tone = 'ink' }: Props = $props();
</script>

<div
	class="relative grid aspect-square place-items-center {tone === 'ivory'
		? 'text-champagne'
		: 'text-gold-deep'} {className}"
	aria-hidden="true"
	data-monogram
>
	<span class="absolute inset-0 rounded-full border border-gold/35"></span>
	<span class="absolute inset-[0.25rem] rounded-full border border-champagne-deep/60"></span>
	<span class="relative font-names leading-none">{label}</span>
</div>

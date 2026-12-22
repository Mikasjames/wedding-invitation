<script lang="ts">
	import { scrollReveal } from '$lib/actions/scroll-reveal';
	import Ornament from '$lib/components/Ornament.svelte';
	import SectionEdge from '$lib/components/SectionEdge.svelte';
	import RsvpFlow from '$lib/rsvp/RsvpFlow.svelte';
	import { wedding } from '$lib/lib/wedding';
	import type { RsvpFlow as RsvpFlowState } from '$lib/rsvp/rsvp.svelte';

	interface Props {
		flow?: RsvpFlowState;
	}

	let { flow }: Props = $props();

	const mode = $derived.by(() => {
		if (flow?.household) return flow.household.attendanceMode;
		if (flow?.phase === 'loading') return 'loading';
		return 'zoom';
	});
	const isZoom = $derived(mode === 'zoom');
	const isResolving = $derived(mode === 'loading');
</script>

<section class="relative overflow-hidden bg-champagne/30 px-6 py-24" use:scrollReveal>
	<SectionEdge color="#e8dace" />

	<!--
		The response card's lace. Kept to a single, very faint field here rather
		than repeated across the closing sections, so the middle of the page has
		one texture moment instead of a pattern. The form sits on solid paper
		above it, so the low contrast never touches the inputs.
	-->
	<div
		class="pointer-events-none absolute inset-0 opacity-[0.022]"
		style="background-image: url('/lace.svg'); background-size: 220px 220px;"
		aria-hidden="true"
	></div>

	<div class="relative z-10 mx-auto flex max-w-md flex-col items-center text-center">
		<p class="font-body text-[0.625rem] font-medium tracking-[0.34em] text-gold-deep uppercase">
			Kindly respond
		</p>
		<Ornament class="my-6" reveal />
		<p class="font-display text-lg text-ink/70">
			{#if isResolving}
				Please let us know by {wedding.rsvp.deadline}.
			{:else if isZoom}
				Please let us know by {wedding.rsvp.deadline}. Zoom meeting details will be
				provided later.
			{:else}
				Please let us know by {wedding.rsvp.deadline}. If your invitation included a link,
				open it and your seats will already be waiting for you.
			{/if}
		</p>

		<RsvpFlow class="mt-10" {flow} />
	</div>
</section>

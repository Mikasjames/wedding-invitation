<script lang="ts">
	import { scrollReveal } from '$lib/actions/scroll-reveal';
	import Ornament from '$lib/components/Ornament.svelte';
	import SectionEdge from '$lib/components/SectionEdge.svelte';
	import RsvpFlow from '$lib/rsvp/RsvpFlow.svelte';
	import { wedding } from '$lib/lib/wedding';
</script>

<section class="relative overflow-hidden bg-champagne/30 px-6 py-24" use:scrollReveal>
	<SectionEdge color="#dfd7d3" />

	<div class="relative z-10 mx-auto flex max-w-md flex-col items-center text-center">
		<p class="font-body text-[10px] font-medium tracking-[0.34em] text-gold-deep uppercase">
			Kindly respond
		</p>
		<Ornament class="my-6" reveal />
		<p class="font-display text-lg text-ink/70">
			Please let us know by {wedding.rsvp.deadline}. If your invitation included a link,
			open it and your seats will already be waiting for you.
		</p>

		<RsvpFlow class="mt-10" />
	</div>
</section>

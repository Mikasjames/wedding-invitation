<script lang="ts">
	import { parallax } from '$lib/actions/parallax';
	import { scrollReveal } from '$lib/actions/scroll-reveal';
	import Ornament from '$lib/components/Ornament.svelte';
	import SectionEdge from '$lib/components/SectionEdge.svelte';
	import Sprig from '$lib/components/Sprig.svelte';
	import { wedding } from '$lib/lib/wedding';
</script>

<section class="relative overflow-hidden bg-powder/30 px-6 py-24">
	<SectionEdge color="#e7d8cb" />

	<div
		class="pointer-events-none absolute inset-0 opacity-[0.022]"
		style="background-image: url('/lace.svg'); background-size: 220px 220px;"
		aria-hidden="true"
	></div>

	<div
		class="pointer-events-none absolute -top-[7%] -left-[6%] w-[42%] max-w-[15rem] opacity-[0.1]"
		use:parallax={{ speed: 0.04, max: 28 }}
	>
		<Sprig src="/plants/plant_3.svg" ratio={745 / 647} />
	</div>

	<div class="relative z-10 mx-auto flex max-w-md flex-col items-center text-center">
		<div use:scrollReveal>
			<p class="font-body text-[10px] font-medium tracking-[0.34em] text-gold-deep uppercase">
				Registry
			</p>
			<Ornament class="my-6" reveal />
			<p class="font-display text-lg text-ink/70">
				Your presence is the only gift we ask for. For those who insist:
			</p>
		</div>

		<div class="mt-8 flex flex-col gap-4">
			{#each wedding.registry as item, i}
				<a
					use:scrollReveal={{ delay: i * 70, variant: 'up' }}
					href={item.url}
					target="_blank"
					rel="noopener noreferrer"
					class="group inline-flex items-center justify-center gap-2.5 font-body text-[11px] font-medium tracking-[0.28em] text-gold-deep uppercase underline-offset-4 hover:underline"
				>
					<svg
						viewBox="0 0 24 24"
						class="h-4 w-4 shrink-0 transition-transform duration-500 ease-luxury group-hover:-rotate-6"
						fill="none"
						stroke="currentColor"
						stroke-width="1.4"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"
					>
						<path d="M4 10h16v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-9Z" />
						<path d="M3 7h18v3H3zM12 7v13" />
						<path d="M12 7S10.5 3 8.5 3a2 2 0 1 0 0 4M12 7s1.5-4 3.5-4a2 2 0 1 1 0 4" />
					</svg>
					{item.name}
				</a>
			{/each}
		</div>
	</div>
</section>

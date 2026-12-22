<script lang="ts">
	import { scrollReveal } from '$lib/actions/scroll-reveal';
	import Ornament from '$lib/components/Ornament.svelte';
	import SectionEdge from '$lib/components/SectionEdge.svelte';
	import { wedding } from '$lib/lib/wedding';
</script>

<section class="relative overflow-hidden bg-powder/30 px-6 py-24">
	<SectionEdge color="#dbd4d2" />

	<div class="relative z-10 mx-auto flex max-w-md flex-col items-center text-center">
		<div use:scrollReveal>
			<p class="font-body text-[0.625rem] font-medium tracking-[0.34em] text-gold-deep uppercase">
				Dress Code
			</p>
			<Ornament class="my-6" reveal />
			<h3 class="font-display text-2xl text-ink">{wedding.dressCode.title}</h3>
			<p class="mt-4 font-display text-lg leading-relaxed text-ink/70">
				{wedding.dressCode.description}
			</p>
		</div>

		<ul
			class="mt-8 flex flex-wrap justify-center gap-x-3 gap-y-6"
			aria-label="Dress code colors"
			data-palette
		>
			{#each wedding.dressCode.palette as colour, i}
				<li
					class="flex w-[4.5rem] flex-col items-center gap-2"
					data-palette-swatch
					use:scrollReveal={{ delay: i * 50, variant: 'scale' }}
				>
					<span
						class="relative h-14 w-14 rounded-xl shadow-[0_6px_14px_-8px_rgb(62_72_84/0.55)] ring-1 ring-ink/15"
						style:background-color={colour.hex}
						aria-hidden="true"
					>
						<span class="absolute inset-1 rounded-lg border border-dashed border-ink/25"></span>
						<span
							class="absolute inset-0 rounded-xl bg-gradient-to-br from-white/25 via-transparent to-ink/10"
						></span>
					</span>
					<span class="font-body text-[0.625rem] font-medium tracking-[0.16em] text-bronze uppercase">
						{colour.name}
					</span>
				</li>
			{/each}
		</ul>
	</div>
</section>

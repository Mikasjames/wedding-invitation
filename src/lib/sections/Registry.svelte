<script lang="ts">
	import { scrollReveal } from '$lib/actions/scroll-reveal';
	import Ornament from '$lib/components/Ornament.svelte';
	import SectionEdge from '$lib/components/SectionEdge.svelte';
	import { wedding } from '$lib/lib/wedding';
</script>

<section class="relative overflow-hidden bg-powder/30 px-6 py-24">
	<SectionEdge color="#e7d8cb" />

	<div class="relative z-10 mx-auto flex max-w-md flex-col items-center text-center">
		<div use:scrollReveal>
			<p class="font-body text-[0.625rem] font-medium tracking-[0.34em] text-gold-deep uppercase">
				Gifts
			</p>
			<Ornament class="my-6" reveal />
			<p class="font-display text-lg text-ink/70">
				Your presence is the only gift we ask for. For those who insist:
			</p>
		</div>

		<!--
			The QR is shown at its own black-on-white contrast, with no opacity,
			filter or colour treatment: it is the one element on the page that has
			to survive a scan. The source file already carries a white quiet zone.
		-->
		<figure
			use:scrollReveal={{ delay: 120, variant: 'scale' }}
			class="mt-9 flex flex-col items-center border border-gold/25 bg-white px-7 pt-7 pb-6 shadow-luxe"
		>
			<img
				src={wedding.gcash.qr}
				alt="GCash QR code — scan with the GCash app to send a gift to {wedding.names}"
				width="650"
				height="650"
				loading="lazy"
				decoding="async"
				class="h-[12.1875rem] w-[12.1875rem] sm:h-[16.25rem] sm:w-[16.25rem]"
			/>
			<figcaption class="mt-5 flex flex-col items-center">
				<p class="font-body text-[0.625rem] font-medium tracking-[0.34em] text-gold-deep uppercase">
					{wedding.gcash.label}
				</p>
				<dl
					class="mt-4 grid grid-cols-[auto_auto] items-baseline gap-x-3 gap-y-1.5 font-display text-[0.8125rem]"
				>
					{#each wedding.gcash.details as detail}
						<dt
							class="text-right font-body text-[0.5625rem] font-medium tracking-[0.14em] text-ink/55 uppercase"
						>
							{detail.label}
						</dt>
						<dd class="text-left text-ink/80 whitespace-nowrap">{detail.value}</dd>
					{/each}
				</dl>
				<p class="mt-3 font-display text-sm text-ink/60">{wedding.gcash.hint}</p>
			</figcaption>
		</figure>
	</div>
</section>

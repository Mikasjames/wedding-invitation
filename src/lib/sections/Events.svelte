<script lang="ts">
	import { scrollReveal } from '$lib/actions/scroll-reveal';
	import AddToCalendar from '$lib/calendar/AddToCalendar.svelte';
	import MonogramMedallion from '$lib/components/MonogramMedallion.svelte';
	import SectionEdge from '$lib/components/SectionEdge.svelte';
	import { wedding } from '$lib/lib/wedding';
	import { invitationLink } from '$lib/rsvp/message';
	import type { RsvpFlow } from '$lib/rsvp/rsvp.svelte';

	interface Props {
		flow?: RsvpFlow;
	}

	let { flow }: Props = $props();

	const mode = $derived.by(() => {
		if (flow?.household) return flow.household.attendanceMode;
		if (flow?.phase === 'loading') return 'loading';
		return 'zoom';
	});
	const isZoom = $derived(mode === 'zoom');
	const isResolving = $derived(mode === 'loading');

	// A guest who has resolved to a household gets their personal capability
	// link. Anyone else — the public page, or a failed lookup — gets the public
	// invitation rather than embedding a code that resolved to nothing.
	const invitationUrl = $derived(
		flow?.household && flow.code
			? invitationLink(wedding.siteUrl, flow.code)
			: `${wedding.siteUrl}/`
	);

	function mapUrl(map: { lat: number; lng: number }): string {
		return `https://www.google.com/maps/search/?api=1&query=${map.lat},${map.lng}`;
	}
</script>

<section class="relative overflow-hidden bg-powder/40 px-6 py-24">
	<SectionEdge color="#e3d9d3" />

	<div class="relative z-10 mx-auto flex max-w-3xl flex-col items-center text-center">
		<div class="flex flex-col items-center" use:scrollReveal>
			<p class="font-body text-[0.625rem] font-medium tracking-[0.34em] text-gold-deep uppercase">
				{isResolving ? 'The Day' : isZoom ? 'Join Online' : 'The Day'}
			</p>
			<MonogramMedallion class="my-6 h-20 w-20 text-lg" />
		</div>

		{#if isResolving}
			<div class="mt-2 w-full max-w-xl" use:scrollReveal={{ delay: 80, variant: 'up' }}>
				<p class="font-display text-lg text-ink/50">Loading your invitation details…</p>
			</div>
		{:else if isZoom}
			<div class="mt-2 w-full max-w-xl" use:scrollReveal={{ delay: 80, variant: 'up' }}>
				<h3 class="font-display text-2xl text-ink">{wedding.zoom.title}</h3>
				<p class="mt-3 font-display text-lg text-ink/70">{wedding.zoom.description}</p>
				<p
					class="mt-6 inline-block rounded-full border border-gold/30 bg-ivory/70 px-5 py-3 font-body text-[0.6875rem] font-medium tracking-[0.16em] text-gold-deep uppercase"
				>
					{wedding.zoom.note}
				</p>
				<p class="mt-6 font-body text-[0.6875rem] leading-relaxed text-ink/50">
					{wedding.dateLabel} · {wedding.city} ({wedding.timeZoneLabel})
				</p>
				<AddToCalendar class="mt-8" mode="zoom" {invitationUrl} />
			</div>
		{:else}
			<div class="relative mt-2 w-full max-w-2xl">
				<span
					class="pointer-events-none absolute top-0 bottom-0 left-4 w-px bg-gradient-to-b from-transparent via-gold/40 to-transparent md:left-1/2"
					aria-hidden="true"
				></span>

				<ol class="flex flex-col gap-10 md:gap-14">
					{#each wedding.events as event, i (event.name)}
						<li
							class="relative md:grid md:grid-cols-[1fr_2rem_1fr] md:items-center md:gap-6"
							use:scrollReveal={{ delay: i * 80, variant: 'up' }}
						>
							<span
								class="absolute top-2 left-4 z-10 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border border-gold/60 bg-ivory md:left-1/2"
								aria-hidden="true"
							></span>

							<div
								class="pl-10 text-left md:pl-0 {i % 2 === 0
									? 'md:col-start-1 md:pr-6 md:text-right'
									: 'md:col-start-3 md:pl-6 md:text-left'}"
							>
								<h3 class="font-display text-2xl text-ink">{event.name}</h3>
								<p
									class="mt-1 font-body text-[0.6875rem] font-medium tracking-[0.28em] text-gold-deep uppercase"
								>
									{event.time} {wedding.timeZoneLabel} · {event.venue}
								</p>
								{#if 'address' in event && event.address}
									<p class="mt-2 font-body text-[0.6875rem] leading-relaxed text-ink/60">
										{event.address}
									</p>
								{/if}
								{#if event.description}
									<p class="mt-3 font-display text-lg text-ink/70">{event.description}</p>
								{/if}
								{#if 'map' in event && event.map}
									<a
										href={mapUrl(event.map)}
										target="_blank"
										rel="noopener noreferrer"
										class="mt-4 inline-flex items-center gap-2 rounded-full border border-gold/30 px-4 py-2 font-body text-[0.625rem] font-medium tracking-[0.2em] text-gold-deep uppercase transition hover:bg-ivory/70"
									>
										<span aria-hidden="true">↗</span>
										Open in Google Maps
									</a>
								{/if}
							</div>
						</li>
					{/each}
				</ol>

				<div class="mt-10" use:scrollReveal={{ delay: 160, variant: 'up' }}>
					<AddToCalendar mode="in-person" {invitationUrl} />
				</div>
			</div>
		{/if}
	</div>
</section>

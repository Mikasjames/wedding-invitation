<script lang="ts">
	import { browser } from '$app/environment';
	import { page } from '$app/state';
	import Reveal from './Reveal.svelte';
	import Hero from '$lib/sections/Hero.svelte';
	import Portrait from '$lib/sections/Portrait.svelte';
	import Events from '$lib/sections/Events.svelte';
	import Interlude from '$lib/sections/Interlude.svelte';
	import Attire from '$lib/sections/Attire.svelte';
	import Garden from '$lib/sections/Garden.svelte';
	import Rsvp from '$lib/sections/Rsvp.svelte';
	import Registry from '$lib/sections/Registry.svelte';
	import Footer from './Footer.svelte';
	import { wedding } from '$lib/lib/wedding';
	import { getBackend } from '$lib/rsvp/firebase.client';
	import { RsvpFlow } from '$lib/rsvp/rsvp.svelte';

	interface Props {
		kind?: 'curtain' | 'envelope';
	}

	let { kind = 'envelope' }: Props = $props();

	const flow = new RsvpFlow({ getBackend, storage: browser ? localStorage : null });

	// A guest who taps their personal link should land on their household. Read
	// from `page.url` rather than a `load` function: `load` runs at prerender
	// time, so a query string would be baked into the static HTML.
	$effect(() => {
		const code = page.url.searchParams.get('code');
		if (code) flow.lookup(code);
	});
</script>

<svelte:head>
	<title>{wedding.names} · {wedding.dateLabel}</title>
	<meta name="description" content={wedding.description} />

	<link rel="canonical" href="{wedding.siteUrl}/" />
	<meta property="og:type" content="website" />
	<meta property="og:url" content="{wedding.siteUrl}/" />
	<meta property="og:title" content="{wedding.names} — {wedding.dateLabel}" />
	<meta property="og:description" content={wedding.description} />
	<meta property="og:image" content="{wedding.siteUrl}/images/og.jpg" />
	<meta property="og:image:type" content="image/jpeg" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content="Lemuel and Michal — 9 February 2027" />

	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:image" content="{wedding.siteUrl}/images/og.jpg" />

	<link rel="preload" as="image" href="/seal.svg" fetchpriority="high" />
</svelte:head>

<!--
	The invitation hook scopes app.css's portrait-tablet root scale; the
	standalone /rsvp/ page carries the same class. The grain stays outside it
	because it is a fixed, size-independent texture.
-->
<div class="invitation">
	<Reveal {kind} monogram={wedding.monogram} hint="">
		<Hero />
		<Portrait />
		<Events {flow} />
		<Interlude />
		<Attire />
		<Garden />
		<Rsvp {flow} />
		<Registry />
		<Footer />
	</Reveal>
</div>

<!-- A single static grain layer, above the invitation but below the envelope
     and the music toggle, so the whole page reads as cardstock rather than a
     flat colour field. Generated once by the browser and never animated. -->
<div class="grain" aria-hidden="true"></div>

<style>
	.grain {
		position: fixed;
		inset: 0;
		z-index: 30;
		pointer-events: none;
		opacity: 0.22;
		mix-blend-mode: soft-light;
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.78' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)' opacity='0.45'/%3E%3C/svg%3E");
		background-size: 180px 180px;
	}

	@media print {
		.grain {
			display: none;
		}
	}
</style>

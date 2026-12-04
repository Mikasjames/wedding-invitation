<script lang="ts">
	import { wedding } from '$lib/lib/wedding';
	import MonogramMedallion from './MonogramMedallion.svelte';
	import Ornament from './Ornament.svelte';
	import SectionEdge from './SectionEdge.svelte';
	import Sprig from './Sprig.svelte';
</script>

<!--
	The page had no closing beat: it simply stopped after the registry. This is
	the same paper-and-ink vocabulary turned over — slate stock, champagne type,
	one last monogram — so the scroll ends on a deliberate full stop.
-->
<footer
	class="relative overflow-hidden bg-ink px-6 pt-20 text-ivory"
	style="padding-bottom: max(5rem, env(safe-area-inset-bottom))"
>
	<SectionEdge color="#cdc4bd" />

	<Sprig
		src="/plants/plant_3.svg"
		ratio={745 / 647}
		class="absolute -bottom-[16%] -left-[18%] max-w-[min(58%,22rem)] opacity-[0.1]"
	/>
	<Sprig
		src="/plants/plant_1.svg"
		ratio={640 / 725}
		class="absolute -top-[18%] -right-[16%] max-w-[min(46%,18rem)] opacity-[0.09] -scale-x-100"
	/>

	<div class="relative z-10 mx-auto flex max-w-md flex-col items-center text-center">
		<MonogramMedallion class="h-16 w-16 text-xl" tone="ivory" />

		<p class="mt-7 font-names text-[2.15rem] leading-none text-champagne">With love,</p>
		<p class="mt-2 font-display text-2xl tracking-[0.08em] text-ivory">{wedding.names}</p>

		<Ornament class="my-7" tone="ivory" />

		<p class="font-body text-[10px] font-medium tracking-[0.34em] text-champagne/75 uppercase">
			{wedding.dateShort} · {wedding.city}
		</p>
	</div>
</footer>

<script lang="ts">
	import {
		CALENDAR_FILENAME,
		calendarEntry,
		googleCalendarUrl,
		icsText,
		type CalendarMode
	} from './calendar';

	interface Props {
		mode: CalendarMode;
		/** The guest's personal invitation link once known, otherwise the public site. */
		invitationUrl: string;
		class?: string;
	}

	let { mode, invitationUrl, class: className = '' }: Props = $props();

	const entry = $derived(calendarEntry({ mode, invitationUrl }));
	const googleUrl = $derived(googleCalendarUrl(entry));

	function downloadIcs() {
		const blob = new Blob([icsText(entry)], { type: 'text/calendar;charset=utf-8' });
		const url = URL.createObjectURL(blob);
		const link = document.createElement('a');

		link.href = url;
		link.download = CALENDAR_FILENAME;
		link.hidden = true;
		document.body.append(link);
		link.click();
		link.remove();
		// Safari may not have started reading the blob by the time click() returns.
		setTimeout(() => URL.revokeObjectURL(url), 1000);
	}
</script>

<div class="flex flex-col items-center gap-3 {className}" data-add-to-calendar>
	<p class="font-body text-[0.625rem] font-medium tracking-[0.3em] text-gold-deep uppercase">
		Add to calendar
	</p>
	<div class="flex flex-wrap items-center justify-center gap-3">
		<a
			href={googleUrl}
			target="_blank"
			rel="noopener noreferrer"
			class="rounded-full border border-gold/30 bg-ivory/70 px-5 py-2.5 font-body text-[0.625rem] font-medium tracking-[0.2em] text-gold-deep uppercase transition hover:border-gold/50 hover:bg-ivory focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-deep"
		>
			Google Calendar
		</a>
		<button
			type="button"
			onclick={downloadIcs}
			class="rounded-full border border-gold/30 bg-ivory/70 px-5 py-2.5 font-body text-[0.625rem] font-medium tracking-[0.2em] text-gold-deep uppercase transition hover:border-gold/50 hover:bg-ivory focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-deep"
		>
			Apple / Outlook (.ics)
		</button>
	</div>
</div>

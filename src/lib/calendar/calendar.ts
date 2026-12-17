import { wedding } from '../lib/wedding';

/** Who the calendar entry is for. Unresolved visitors follow the public Zoom view. */
export type CalendarMode = 'in-person' | 'zoom';

export interface CalendarEntry {
	title: string;
	start: Date;
	end: Date;
	description: string;
	location?: string;
	/** The guest's invitation, also written as the ICS URL property. */
	url: string;
}

/**
 * The one calendar event offered to every guest.
 *
 * Both audiences save the same evening, 3:00–9:00 PM Philippine time. Only the
 * description and location differ: in-person guests get both venues and the
 * reception time, while Zoom guests get the joining note and no physical
 * address. `invitationUrl` is personal when the household has been resolved,
 * and the public invitation otherwise, so it always opens something useful.
 */
export function calendarEntry({
	mode,
	invitationUrl
}: {
	mode: CalendarMode;
	invitationUrl: string;
}): CalendarEntry {
	const invitationLine = `${wedding.calendar.invitationLabel}: ${invitationUrl}`;

	if (mode === 'zoom') {
		const ceremonyTime = wedding.events[0].time;

		return {
			title: wedding.calendar.title,
			start: wedding.start,
			end: wedding.calendar.end,
			description: [
				`${wedding.calendar.zoomIntro} at ${ceremonyTime} Philippine time.`,
				wedding.zoom.note,
				'',
				invitationLine
			].join('\n'),
			url: invitationUrl
		};
	}

	const [ceremony, reception] = wedding.events;

	return {
		title: wedding.calendar.title,
		start: wedding.start,
		end: wedding.calendar.end,
		description: [
			formatEvent(ceremony),
			'',
			formatEvent(reception),
			'',
			invitationLine
		].join('\n'),
		location: `${ceremony.venue}, ${ceremony.address}`,
		url: invitationUrl
	};
}

function formatEvent(event: (typeof wedding.events)[number]): string {
	return [
		`${event.name}: ${event.time} ${wedding.timeZoneLabel}`,
		event.venue,
		event.address
	].join('\n');
}

/** The filename shown on the guest's device. Deliberately carries no code. */
export const CALENDAR_FILENAME = 'lemuel-and-michal-wedding.ics';

/**
 * Google Calendar's "add event" template link. The times are UTC instants so
 * Google resolves the ceremony's 3:00 PM Manila start correctly in every guest
 * timezone; it is not a floating local time.
 */
export function googleCalendarUrl(entry: CalendarEntry): string {
	const url = new URL('https://calendar.google.com/calendar/render');

	url.searchParams.set('action', 'TEMPLATE');
	url.searchParams.set('text', entry.title);
	url.searchParams.set('dates', `${utcStamp(entry.start)}/${utcStamp(entry.end)}`);
	url.searchParams.set('details', entry.description);
	if (entry.location) url.searchParams.set('location', entry.location);

	return url.toString();
}

/**
 * The downloadable `.ics` for Apple Calendar, Outlook and anything else that
 * imports iCalendar files.
 *
 * `stamp` is injectable so tests can pin DTSTAMP. It defaults to now, because
 * RFC 5545 wants the moment the file was generated.
 */
export function icsText(entry: CalendarEntry, stamp: Date = new Date()): string {
	const host = new URL(wedding.siteUrl).host;

	const lines = [
		'BEGIN:VCALENDAR',
		'VERSION:2.0',
		`PRODID:-//${host}//Wedding Invitation//EN`,
		'CALSCALE:GREGORIAN',
		'METHOD:PUBLISH',
		'BEGIN:VEVENT',
		`UID:wedding-${utcStamp(entry.start).slice(0, 8)}@${host}`,
		`DTSTAMP:${utcStamp(stamp)}`,
		`DTSTART:${utcStamp(entry.start)}`,
		`DTEND:${utcStamp(entry.end)}`,
		`SUMMARY:${escapeIcsText(entry.title)}`,
		`DESCRIPTION:${escapeIcsText(entry.description)}`,
		...(entry.location ? [`LOCATION:${escapeIcsText(entry.location)}`] : []),
		`URL:${entry.url}`,
		'END:VEVENT',
		'END:VCALENDAR'
	];

	return `${lines.map(foldLine).join('\r\n')}\r\n`;
}

/** `20270209T070000Z` — the basic, UTC form both ICS and Google expect. */
function utcStamp(date: Date): string {
	return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

/**
 * Escape a TEXT value: backslash first, then the three separators and literal
 * line breaks. The replacement for a line break must stay an unescaped `\n`
 * sequence for calendar clients to read it back as a newline.
 */
function escapeIcsText(value: string): string {
	return value
		.replace(/\\/g, '\\\\')
		.replace(/\r\n|\r|\n/g, '\\n')
		.replace(/;/g, '\\;')
		.replace(/,/g, '\\,');
}

/**
 * Fold a content line to 75 octets, continuation lines included. Counted in
 * UTF-8 bytes rather than UTF-16 code units, and stepped by code point so a
 * multi-byte character is never cut in half. The leading space on every
 * continuation is part of the 75.
 */
function foldLine(line: string): string {
	const encoder = new TextEncoder();
	const chunks: string[] = [];
	let chunk = '';
	let bytes = 0;

	for (const char of line) {
		const size = encoder.encode(char).length;
		const limit = chunks.length === 0 ? 75 : 74;

		if (bytes + size > limit) {
			chunks.push(chunk);
			chunk = '';
			bytes = 0;
		}

		chunk += char;
		bytes += size;
	}

	chunks.push(chunk);

	return chunks.join('\r\n ');
}

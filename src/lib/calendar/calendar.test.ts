import { describe, expect, it } from 'vitest';
import { wedding } from '../lib/wedding';
import { calendarEntry, googleCalendarUrl, icsText, type CalendarEntry } from './calendar';

const PERSONAL = 'https://lemuelandmichal.love/?code=W8K9JPTR4M';
const PUBLIC = 'https://lemuelandmichal.love/';
const STAMP = new Date('2026-12-17T01:02:03Z');

/** Undo RFC 5545 line folding so assertions are about content, not wrapping. */
function unfold(ics: string): string[] {
	return ics
		.replace(/\r\n[ \t]/g, '')
		.split('\r\n')
		.filter(Boolean);
}

describe('calendarEntry', () => {
	it('runs from 3 PM to 9 PM Philippine time, stored as UTC instants', () => {
		const entry = calendarEntry({ mode: 'in-person', invitationUrl: PERSONAL });

		expect(entry.title).toBe(wedding.calendar.title);
		expect(entry.start.toISOString()).toBe('2027-02-09T07:00:00.000Z');
		expect(entry.end.toISOString()).toBe('2027-02-09T13:00:00.000Z');
	});

	it('gives in-person guests both events, both venues and their own invitation', () => {
		const entry = calendarEntry({ mode: 'in-person', invitationUrl: PERSONAL });

		expect(entry.description).toContain('The Ceremony: 3:00 PM PHT');
		expect(entry.description).toContain("Kingdom Hall of Jehovah's Witnesses");
		expect(entry.description).toContain('9VW5+8CM, Sto. Domingo St, Tanza, Cavite');
		expect(entry.description).toContain('Reception: 6:00 PM PHT');
		expect(entry.description).toContain("Cedes Events' Place & Catering Services");
		expect(entry.description).toContain('231 Sto. Domingo St, Tanza, 4108 Cavite');
		expect(entry.description).toContain(`Your invitation: ${PERSONAL}`);
		expect(entry.location).toBe(
			"Kingdom Hall of Jehovah's Witnesses, 9VW5+8CM, Sto. Domingo St, Tanza, Cavite"
		);
	});

	it('gives Zoom guests the joining note without a physical venue or reception', () => {
		const entry = calendarEntry({ mode: 'zoom', invitationUrl: PERSONAL });

		expect(entry.description).toContain('Join us online at 3:00 PM Philippine time.');
		expect(entry.description).toContain(wedding.zoom.note);
		expect(entry.description).toContain(`Your invitation: ${PERSONAL}`);
		expect(entry.description).not.toContain('Reception');
		expect(entry.description).not.toContain('Cedes');
		expect(entry.location).toBeUndefined();
	});

	it('uses the public invitation when no household has been resolved', () => {
		for (const mode of ['in-person', 'zoom'] as const) {
			const entry = calendarEntry({ mode, invitationUrl: PUBLIC });

			expect(entry.description).toContain(`Your invitation: ${PUBLIC}`);
			expect(entry.url).toBe(PUBLIC);
		}
	});
});

describe('googleCalendarUrl', () => {
	it('encodes the event, UTC range and description as a template link', () => {
		const entry = calendarEntry({ mode: 'in-person', invitationUrl: PERSONAL });
		const url = new URL(googleCalendarUrl(entry));

		expect(`${url.origin}${url.pathname}`).toBe('https://calendar.google.com/calendar/render');
		expect(url.searchParams.get('action')).toBe('TEMPLATE');
		expect(url.searchParams.get('text')).toBe(entry.title);
		expect(url.searchParams.get('dates')).toBe('20270209T070000Z/20270209T130000Z');
		expect(url.searchParams.get('details')).toBe(entry.description);
		expect(url.searchParams.get('details')).toContain(PERSONAL);
		expect(url.searchParams.get('location')).toBe(entry.location);
	});

	it('omits location for Zoom guests', () => {
		const entry = calendarEntry({ mode: 'zoom', invitationUrl: PERSONAL });
		const url = new URL(googleCalendarUrl(entry));

		expect(url.searchParams.has('location')).toBe(false);
	});
});

describe('icsText', () => {
	function entry(mode: 'in-person' | 'zoom' = 'in-person'): CalendarEntry {
		return calendarEntry({ mode, invitationUrl: PERSONAL });
	}

	it('is a VCALENDAR with CRLF endings and the correct UTC range', () => {
		const ics = icsText(entry(), STAMP);
		const lines = unfold(ics);

		expect(ics.endsWith('\r\n')).toBe(true);
		expect(ics.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
		expect(lines[0]).toBe('BEGIN:VCALENDAR');
		expect(lines.at(-1)).toBe('END:VCALENDAR');
		expect(lines).toContain('VERSION:2.0');
		expect(lines).toContain('BEGIN:VEVENT');
		expect(lines).toContain('DTSTAMP:20261217T010203Z');
		expect(lines).toContain('DTSTART:20270209T070000Z');
		expect(lines).toContain('DTEND:20270209T130000Z');
		expect(lines).toContain(`SUMMARY:${wedding.calendar.title}`);
		expect(lines).toContain(`URL:${PERSONAL}`);
	});

	it('keeps the guest’s code out of the UID and filename-facing fields', () => {
		const lines = unfold(icsText(entry(), STAMP));
		const uid = lines.find((line) => line.startsWith('UID:'));

		expect(uid).toBe('UID:wedding-20270209@lemuelandmichal.love');
		expect(uid).not.toContain('W8K9JPTR4M');
	});

	it('includes the invitation link in the description and URL property', () => {
		const lines = unfold(icsText(entry('zoom'), STAMP));
		const description = lines.find((line) => line.startsWith('DESCRIPTION:'));

		expect(description).toContain(`Your invitation: ${PERSONAL}`);
		expect(lines).toContain(`URL:${PERSONAL}`);
	});

	it('writes location and reception details for in-person guests only', () => {
		const inPerson = unfold(icsText(entry('in-person'), STAMP));
		const zoom = unfold(icsText(entry('zoom'), STAMP));

		expect(inPerson.find((line) => line.startsWith('LOCATION:'))).toBe(
			"LOCATION:Kingdom Hall of Jehovah's Witnesses\\, 9VW5+8CM\\, Sto. Domingo St\\, Tanza\\, Cavite"
		);
		expect(zoom.some((line) => line.startsWith('LOCATION:'))).toBe(false);
		expect(zoom.find((line) => line.startsWith('DESCRIPTION:'))).not.toContain('Reception');
	});

	it('escapes text separators and preserves line breaks as \\n', () => {
		const ics = icsText(
			{
				title: 'A, B; C\\D',
				start: new Date('2027-02-09T07:00:00Z'),
				end: new Date('2027-02-09T13:00:00Z'),
				description: 'Line one\nLine two, with; separators\\',
				location: 'Room 1, Hall; Annex',
				url: PUBLIC
			},
			STAMP
		);
		const lines = unfold(ics);

		expect(lines).toContain('SUMMARY:A\\, B\\; C\\\\D');
		expect(lines).toContain('DESCRIPTION:Line one\\nLine two\\, with\\; separators\\\\');
		expect(lines).toContain('LOCATION:Room 1\\, Hall\\; Annex');
	});

	it('folds every physical line to at most 75 octets without splitting characters', () => {
		const ics = icsText(entry(), STAMP);
		const encoder = new TextEncoder();
		const physical = ics.split('\r\n').filter(Boolean);

		for (const line of physical) {
			expect(encoder.encode(line).length, line).toBeLessThanOrEqual(75);
		}

		// The in-person description is long enough to need continuation lines.
		expect(physical.some((line) => line.startsWith(' '))).toBe(true);
		expect(unfold(ics).find((line) => line.startsWith('DESCRIPTION:'))).toContain(
			'231 Sto. Domingo St\\, Tanza\\, 4108 Cavite'
		);
	});
});

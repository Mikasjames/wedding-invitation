import { describe, expect, it } from 'vitest';
import { readAdminRow, type AdminRow } from './row';
import { filterMessages, guestMessages, matchesMessageQuery } from './messages';

function row(overrides: Partial<AdminRow> & { code?: string } = {}): AdminRow {
	const { code = 'W8K9JPTR4M', ...data } = overrides;

	return readAdminRow(code, {
		householdName: 'Dela Cruz Family',
		side: 'bride',
		seatsAllocated: 4,
		active: true,
		status: 'attending',
		partySize: 2,
		...data
	})!;
}

const OLDER = row({
	code: 'AAAAAAAAA1',
	householdName: 'Santos',
	message: 'Congratulations to you both!',
	respondedAt: new Date('2027-01-01T10:00:00Z')
});
const NEWER = row({
	code: 'BBBBBBBBB2',
	householdName: 'Lim, Maria Cristina',
	message: 'We would not miss it for the world.',
	status: 'declined',
	partySize: 0,
	respondedAt: new Date('2027-01-02T10:00:00Z')
});
const UNDATED = row({
	code: 'CCCCCCCCC3',
	householdName: 'Aguinaldo',
	message: 'See you there.',
	respondedAt: null
});
const ARCHIVED = row({
	code: 'DDDDDDDDD4',
	householdName: 'Dropped',
	message: 'Best wishes from afar.',
	active: false,
	respondedAt: new Date('2026-12-31T10:00:00Z')
});
const SILENT = row({
	code: 'EEEEEEEEE5',
	householdName: 'Quiet',
	message: '',
	respondedAt: new Date('2027-01-03T10:00:00Z')
});
const BLANK = row({
	code: 'FFFFFFFFFF6',
	householdName: 'Whitespace',
	message: '   \n  ',
	respondedAt: new Date('2027-01-03T10:00:00Z')
});

function names(rows: AdminRow[]): string[] {
	return rows.map((r) => r.householdName);
}

describe('guestMessages', () => {
	it('keeps only households that wrote something', () => {
		expect(names(guestMessages([OLDER, SILENT, BLANK, NEWER]))).toEqual([
			'Lim, Maria Cristina',
			'Santos'
		]);
	});

	it('orders newest first and puts undated messages last', () => {
		expect(names(guestMessages([UNDATED, OLDER, NEWER]))).toEqual([
			'Lim, Maria Cristina',
			'Santos',
			'Aguinaldo'
		]);
	});

	it('keeps archived households so a received note is not lost', () => {
		expect(names(guestMessages([ARCHIVED, OLDER]))).toEqual(['Santos', 'Dropped']);
	});

	it('is empty when nobody left a message', () => {
		expect(guestMessages([SILENT, BLANK])).toEqual([]);
		expect(guestMessages([])).toEqual([]);
	});

	it('leaves the rows it was given alone', () => {
		const rows = [UNDATED, OLDER, NEWER];
		const before = names(rows);

		guestMessages(rows);

		expect(names(rows)).toEqual(before);
	});
});

describe('filterMessages', () => {
	const messages = guestMessages([OLDER, NEWER, UNDATED, ARCHIVED]);

	it('matches on the household name, in any case', () => {
		expect(names(filterMessages(messages, 'lim'))).toEqual(['Lim, Maria Cristina']);
	});

	it('matches on the message itself, in any case', () => {
		expect(names(filterMessages(messages, 'MISS IT'))).toEqual(['Lim, Maria Cristina']);
	});

	it('returns everything when nothing has been typed', () => {
		expect(filterMessages(messages, '')).toEqual(messages);
		expect(filterMessages(messages, '   ')).toEqual(messages);
	});

	it('finds nothing when nothing matches', () => {
		expect(filterMessages(messages, 'zzzz')).toEqual([]);
	});

	it('still matches the household name when a household left no message', () => {
		expect(matchesMessageQuery(SILENT, 'quiet')).toBe(true);
		expect(matchesMessageQuery(SILENT, 'congratulations')).toBe(false);
	});
});

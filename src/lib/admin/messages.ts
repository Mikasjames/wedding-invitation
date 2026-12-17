import type { AdminRow } from './row';

/**
 * The guest notes left for the couple, newest first.
 *
 * Derived from the same `AdminRow`s the guest list already holds, not from a
 * separate Firestore query. The dashboard loads the whole collection once so the
 * totals strip can count it; a second, paginated query for messages would read
 * the same documents again and let the two views disagree about what exists.
 *
 * Archived households are kept: a note written before a household was archived
 * is still something the couple received. The view marks them archived rather
 * than hiding them. Whitespace-only messages are dropped — a blank textarea is
 * not a note.
 */
export function guestMessages(rows: AdminRow[]): AdminRow[] {
	return rows
		.filter((row) => row.message.trim() !== '')
		.sort((a, b) => {
			const at = a.respondedAt?.getTime() ?? null;
			const bt = b.respondedAt?.getTime() ?? null;

			// A message without a timestamp still belongs in the list; it sorts
			// after every dated one rather than ahead of them as an epoch would.
			if (at === null && bt === null) return a.householdName.localeCompare(b.householdName);
			if (at === null) return 1;
			if (bt === null) return -1;
			if (at !== bt) return bt - at;

			return a.householdName.localeCompare(b.householdName);
		});
}

/**
 * Whether a message matches what the couple typed.
 *
 * Household name and the message itself — unlike the guest-list search, which
 * deliberately excludes the guest's message. Here the message is the thing on
 * screen, so searching it is the point. In-memory over a few hundred rows, so
 * there is no query and no debounce.
 */
export function matchesMessageQuery(row: AdminRow, query: string): boolean {
	const needle = query.trim().toLowerCase();

	if (!needle) return true;

	return (
		row.householdName.toLowerCase().includes(needle) ||
		row.message.toLowerCase().includes(needle)
	);
}

/** Narrows the already-ordered messages to the search box. */
export function filterMessages(rows: AdminRow[], query: string): AdminRow[] {
	return rows.filter((row) => matchesMessageQuery(row, query));
}

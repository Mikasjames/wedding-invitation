import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

test('offers a Zoom calendar entry with the public invitation link', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('button', { name: 'Open the invitation' }).click();
	await expect(page.locator('[data-envelope]')).toHaveClass(/invisible/, { timeout: 20_000 });

	const calendar = page.locator('[data-add-to-calendar]');
	await calendar.scrollIntoViewIfNeeded();
	await expect(calendar.getByText('Add to calendar')).toBeVisible();

	const googleHref = await calendar.getByRole('link', { name: 'Google Calendar' }).getAttribute('href');
	const google = new URL(googleHref!);

	expect(google.origin + google.pathname).toBe('https://calendar.google.com/calendar/render');
	expect(google.searchParams.get('action')).toBe('TEMPLATE');
	expect(google.searchParams.get('dates')).toBe('20270209T070000Z/20270209T130000Z');
	expect(google.searchParams.get('details')).toContain('Join us online at 3:00 PM Philippine time.');
	expect(google.searchParams.get('details')).toContain(
		'Your invitation: https://lemuelandmichal.love/'
	);
	expect(google.searchParams.has('location')).toBe(false);

	const [download] = await Promise.all([
		page.waitForEvent('download'),
		calendar.getByRole('button', { name: 'Apple / Outlook (.ics)' }).click()
	]);

	expect(download.suggestedFilename()).toBe('lemuel-and-michal-wedding.ics');

	const ics = await readFile((await download.path())!, 'utf8');
	const unfolded = ics.replace(/\r\n[ \t]/g, '');

	expect(ics).toContain('BEGIN:VCALENDAR\r\n');
	expect(ics).toContain('DTSTART:20270209T070000Z\r\n');
	expect(ics).toContain('DTEND:20270209T130000Z\r\n');
	expect(unfolded).toContain('Your invitation: https://lemuelandmichal.love/');
	expect(unfolded).not.toContain('LOCATION:');
});

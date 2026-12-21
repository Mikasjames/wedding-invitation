import { expect, test, type Page } from '@playwright/test';

/**
 * Portrait tablets sit between the phone and desktop layouts. The invitation
 * scales its root up to 125% inside that band (704–1088px wide, portrait), so
 * the reading measure, type, photos, QR, envelope and botanicals grow together.
 * These cover the iPad mini, 11-inch iPad/Pro, 12.9-inch Pro and 13-inch Pro.
 */
const PORTRAIT_TABLETS = [
	{ label: 'iPad mini', width: 744, height: 1133 },
	{ label: 'iPad 11"', width: 820, height: 1180 },
	{ label: 'iPad Pro 12.9"', width: 1024, height: 1366 },
	{ label: 'iPad Pro 13"', width: 1032, height: 1376 }
] as const;

async function rootFontSize(page: Page): Promise<string> {
	return page.evaluate(() => getComputedStyle(document.documentElement).fontSize);
}

/** Open the envelope quickly and wait for the content to settle. */
async function openInvitation(page: Page) {
	await page.goto('/?revealSpeed=1');
	await page.getByRole('button', { name: 'Open the invitation' }).click();
	await expect(page.locator('[data-envelope]')).toHaveClass(/invisible/, { timeout: 20_000 });
	await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe('');
}

test.describe('portrait tablets', () => {
	for (const size of PORTRAIT_TABLETS) {
		test(`scale the invitation to fill ${size.label} without overflow`, async ({ page }) => {
			await page.setViewportSize({ width: size.width, height: size.height });
			await page.goto('/');

			const state = await page.evaluate(() => {
				const card = document.querySelector('[data-card]')!.getBoundingClientRect();
				return {
					root: getComputedStyle(document.documentElement).fontSize,
					card: { x: card.x, y: card.y, width: card.width, height: card.height },
					viewportWidth: window.innerWidth,
					scrollWidth: document.documentElement.scrollWidth
				};
			});

			expect(state.root, 'root scale').toBe('20px');
			expect(state.scrollWidth, 'no horizontal overflow').toBeLessThanOrEqual(state.viewportWidth);

			// The envelope's rem cap (28.75rem) is 575px at the 125% scale.
			expect(state.card.width, 'envelope width').toBeGreaterThan(500);
			expect(state.card.x, 'envelope left edge').toBeGreaterThanOrEqual(0);
			expect(state.card.y, 'envelope top edge').toBeGreaterThanOrEqual(0);
			expect(state.card.x + state.card.width, 'envelope right edge').toBeLessThanOrEqual(
				state.viewportWidth
			);
			expect(state.card.y + state.card.height, 'envelope bottom edge').toBeLessThanOrEqual(
				size.height
			);
		});
	}

	test('the revealed invitation uses the wider measure and larger hero names', async ({
		page
	}) => {
		await page.setViewportSize({ width: 820, height: 1180 });
		await openInvitation(page);

		const metrics = await page.evaluate(() => {
			const names = document.querySelector('[data-hero-type] img')!.getBoundingClientRect();
			const section = document.querySelectorAll('section')[1];
			const column = section.querySelector(':scope > div:not(.section-edge)');
			return {
				root: getComputedStyle(document.documentElement).fontSize,
				namesWidth: names.width,
				columnMaxWidth: column ? getComputedStyle(column).maxWidth : null,
				scrollWidth: document.documentElement.scrollWidth,
				viewportWidth: window.innerWidth
			};
		});

		expect(metrics.root).toBe('20px');
		expect(metrics.namesWidth).toBeGreaterThanOrEqual(340);
		expect(metrics.columnMaxWidth).toBe('560px');
		expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.viewportWidth);
	});

	test('enlarge hero and footer botanicals on portrait tablets', async ({ page }) => {
		for (const size of PORTRAIT_TABLETS) {
			await page.setViewportSize({ width: size.width, height: size.height });
			await page.goto('/');

			const metrics = await page.evaluate(() => {
				const measure = (selector: string) =>
					[...document.querySelectorAll<HTMLElement>(selector)].map((el) => el.offsetWidth);
				return {
					hero: measure('img[data-sprig]'),
					footer: measure('footer .footer-plant')
				};
			});

			expect(metrics.hero, `${size.label} hero botanicals`).toHaveLength(2);
			expect(metrics.hero[0], `${size.label} top-right plant`).toBeGreaterThanOrEqual(
				size.width * 0.6
			);
			expect(metrics.hero[1], `${size.label} bottom-left plant`).toBeGreaterThanOrEqual(
				size.width * 0.45
			);

			expect(metrics.footer, `${size.label} footer botanicals`).toHaveLength(2);
			expect(metrics.footer[0], `${size.label} footer left plant`).toBeGreaterThanOrEqual(560);
			expect(metrics.footer[1], `${size.label} footer right plant`).toBeGreaterThanOrEqual(480);
		}
	});

	test('phone, landscape tablet, admin and font specimen stay at the base scale', async ({
		page
	}) => {
		const cases = [
			{ label: 'phone', url: '/', width: 375, height: 812, expected: '16px' },
			{ label: 'landscape tablet', url: '/', width: 1024, height: 768, expected: '16px' },
			{ label: 'admin', url: '/admin/', width: 820, height: 1180, expected: '16px' },
			{ label: 'font specimen', url: '/fonts/', width: 820, height: 1180, expected: '16px' },
			{ label: 'standalone RSVP', url: '/rsvp/', width: 820, height: 1180, expected: '20px' }
		];

		for (const item of cases) {
			await page.setViewportSize({ width: item.width, height: item.height });
			await page.goto(item.url);
			expect(await rootFontSize(page), item.label).toBe(item.expected);
		}
	});
});

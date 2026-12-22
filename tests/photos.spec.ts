import { expect, test, type Page } from '@playwright/test';
import { wedding } from '../src/lib/lib/wedding';

const PHOTOS = [
	{ name: 'portrait', alt: wedding.photos.portraitAlt },
	{ name: 'interlude', alt: wedding.photos.interludeAlt },
	{ name: 'garden', alt: wedding.photos.gardenAlt }
];

async function openInvitation(page: Page, path: string) {
	// The envelope paces itself from this query parameter; the curtain ignores
	// it and runs its own timing. Either way, wait for the reveal layer to go.
	await page.goto(`${path}?revealSpeed=1`);
	await page.getByRole('button', { name: 'Open the invitation' }).click();

	const reveal = path === '/curtain/' ? '[data-curtain]' : '[data-envelope]';
	await expect(page.locator(reveal)).toHaveClass(/invisible/, { timeout: 20_000 });
	await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe('');
}

for (const path of ['/', '/curtain/']) {
	test(`all three keepsakes render on ${path}`, async ({ page }) => {
		await openInvitation(page, path);

		for (const photo of PHOTOS) {
			const image = page.getByRole('img', { name: photo.alt, exact: true });
			await expect(image, photo.name).toHaveCount(1);
			await image.scrollIntoViewIfNeeded();
			await expect
				.poll(
					() =>
						image.evaluate(
							(img: HTMLImageElement) => img.complete && img.naturalWidth > 0 && img.currentSrc
						),
					{ message: `${photo.name} should load`, timeout: 10_000 }
				)
				.toContain(`/images/photos/${photo.name}-`);
			await expect(image).toBeVisible();
		}
	});
}

test.describe('mobile keepsake', () => {
	test.use({ viewport: { width: 375, height: 812 } });

	test('the garden photo uses the pre-cropped 4:5 set', async ({ page }) => {
		await openInvitation(page, '/');

		const image = page.getByRole('img', { name: wedding.photos.gardenAlt, exact: true });
		await image.scrollIntoViewIfNeeded();

		await expect
			.poll(
				() =>
					image.evaluate((img: HTMLImageElement) =>
						img.complete && img.naturalWidth > 0 ? img.currentSrc : ''
					),
				{ timeout: 10_000 }
			)
			.toMatch(/\/images\/photos\/garden-(480|720|960|1080)\.(avif|webp|jpg)$/);

		const info = await image.evaluate((img: HTMLImageElement) => {
			const rect = img.getBoundingClientRect();
			return {
				naturalRatio: img.naturalWidth / img.naturalHeight,
				renderedRatio: rect.width / rect.height
			};
		});

		expect(info.naturalRatio).toBeCloseTo(0.8, 2);
		expect(info.renderedRatio).toBeCloseTo(0.8, 2);
	});
});

test.describe('separated keepsakes', () => {
	test.use({ viewport: { width: 1280, height: 900 } });

	test('the garden keepsake sits in its own section between Attire and Rsvp', async ({ page }) => {
		await openInvitation(page, '/');

		const garden = page.getByRole('img', { name: wedding.photos.gardenAlt, exact: true });
		await garden.scrollIntoViewIfNeeded();
		await expect
			.poll(
				() =>
					garden.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0),
				{ message: 'garden should load', timeout: 10_000 }
			)
			.toBe(true);

		const placement = await page.evaluate(
			({ interludeAlt, gardenAlt }) => {
				const find = (alt: string) =>
					[...document.images].find((img) => img.alt === alt) ?? null;
				const interlude = find(interludeAlt);
				const garden = find(gardenAlt);
				if (!interlude || !garden) return null;

				const interludeSection = interlude.closest('section');
				const gardenSection = garden.closest('section');
				if (!interludeSection || !gardenSection) return null;

				const sections = [...document.querySelectorAll('.invitation section')];
				const index = sections.indexOf(gardenSection);
				const rect = garden.getBoundingClientRect();

				return {
					sameSection: interludeSection === gardenSection,
					previous: sections[index - 1]?.textContent ?? '',
					next: sections[index + 1]?.textContent ?? '',
					naturalRatio: garden.naturalWidth / garden.naturalHeight,
					renderedRatio: rect.width / rect.height
				};
			},
			{ interludeAlt: wedding.photos.interludeAlt, gardenAlt: wedding.photos.gardenAlt }
		);

		expect(placement).not.toBeNull();
		if (!placement) return;

		expect(placement.sameSection, 'interlude and garden use separate sections').toBe(false);
		expect(placement.previous).toContain('Dress Code');
		expect(placement.next).toContain('Kindly respond');
		expect(placement.naturalRatio).toBeCloseTo(0.8, 2);
		expect(placement.renderedRatio).toBeCloseTo(0.8, 2);
	});
});

test('every garden derivative resolves as an image', async ({ request }) => {
	for (const width of [480, 720, 960, 1080]) {
		for (const ext of ['avif', 'webp', 'jpg']) {
			const response = await request.get(`/images/photos/garden-${width}.${ext}`);
			expect(response.status(), `garden-${width}.${ext}`).toBe(200);
			expect(response.headers()['content-type']).toMatch(/^image\//);
		}
	}
});

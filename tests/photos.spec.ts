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

test.describe('desktop diptych', () => {
	test.use({ viewport: { width: 1280, height: 900 } });

	test('the interlude and garden photos sit side by side at matching height', async ({ page }) => {
		await openInvitation(page, '/');

		const interlude = page.getByRole('img', { name: wedding.photos.interludeAlt, exact: true });
		const garden = page.getByRole('img', { name: wedding.photos.gardenAlt, exact: true });
		await interlude.scrollIntoViewIfNeeded();

		const boxes = () =>
			page.evaluate(
				({ interludeAlt, gardenAlt }) => {
					const rect = (alt: string) => {
						const img = [...document.images].find((image) => image.alt === alt);
						if (!img) return null;
						const r = img.getBoundingClientRect();
						return { left: r.left, right: r.right, top: r.top, height: r.height };
					};
					return { wide: rect(interludeAlt), tall: rect(gardenAlt) };
				},
				{ interludeAlt: wedding.photos.interludeAlt, gardenAlt: wedding.photos.gardenAlt }
			);

		// Wait for the scroll reveal's scale/up transitions to settle before
		// measuring the rendered boxes.
		await expect
			.poll(async () => {
				const current = await boxes();
				return current.wide && current.tall
					? Math.abs(current.wide.height - current.tall.height)
					: Infinity;
			})
			.toBeLessThan(1.5);

		const { wide, tall } = await boxes();
		expect(wide).not.toBeNull();
		expect(tall).not.toBeNull();
		if (!wide || !tall) return;

		expect(Math.abs(wide.height - tall.height)).toBeLessThan(1.5);
		expect(Math.abs(wide.top - tall.top)).toBeLessThan(1.5);
		expect(tall.left).toBeGreaterThan(wide.right);

		// The pair fills the wider desktop row rather than leaving half empty.
		const sectionWidth = await interlude.evaluate(
			(img) => img.closest('section')!.getBoundingClientRect().width
		);
		expect(tall.right - wide.left).toBeGreaterThan(sectionWidth * 0.85);

		const gardenLoaded = await garden.evaluate(
			(img: HTMLImageElement) => img.complete && img.naturalWidth > 0
		);
		expect(gardenLoaded).toBe(true);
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

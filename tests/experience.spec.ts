import { expect, test } from '@playwright/test';

test.describe('reduced motion', () => {
	test.use({ reducedMotion: 'reduce' });

	test('reveal completes quickly without animation', async ({ page }) => {
		await page.goto('/');
		await page.getByRole('button', { name: 'Open the invitation' }).click();
		await expect(page.locator('[data-envelope]')).toHaveClass(/invisible/, { timeout: 3_000 });
		await expect(page.getByText('Save the date')).toBeVisible();
	});

	test('parallax is skipped entirely', async ({ page }) => {
		await page.goto('/');
		await page.getByRole('button', { name: 'Open the invitation' }).click();
		await expect(page.locator('[data-envelope]')).toHaveClass(/invisible/, { timeout: 3_000 });

		const translations = await page
			.locator('footer .footer-plant')
			.evaluateAll((els) => els.map((el) => getComputedStyle(el).translate));

		expect(translations).toEqual(['none', 'none']);
	});
});

test('footer botanicals drift as the page scrolls', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('button', { name: 'Open the invitation' }).click();
	await expect(page.locator('[data-envelope]')).toHaveClass(/invisible/, { timeout: 20_000 });
	await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe('');

	const plants = page.locator('footer .footer-plant');
	await expect(plants).toHaveCount(2);

	const offsets = () =>
		plants.evaluateAll((els) =>
			els.map((el) => Number.parseFloat(getComputedStyle(el).translate.split(' ')[1] ?? '0'))
		);

	// The page opts into smooth scrolling, which makes `scrollTo` async and the
	// sampled offsets racy. Pin it to instant for the duration of the test.
	await page.evaluate(() => {
		document.documentElement.style.scrollBehavior = 'auto';
	});

	const scrollTo = async (top: number) => {
		await page.evaluate((y) => window.scrollTo(0, y), top);
		await page.waitForFunction((y) => Math.abs(window.scrollY - y) < 2, top);
		await page.waitForTimeout(100);
	};

	const max = await page.evaluate(
		() => document.documentElement.scrollHeight - window.innerHeight
	);
	await scrollTo(max);
	const atBottom = await offsets();

	await scrollTo(Math.max(0, max - 500));
	const higherUp = await offsets();

	expect(Math.abs(atBottom[0] - higherUp[0])).toBeGreaterThan(20);
	expect(Math.abs(atBottom[1] - higherUp[1])).toBeGreaterThan(10);
});

test('hero drift ignores a toolbar-style viewport change', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('button', { name: 'Open the invitation' }).click();
	await expect(page.locator('[data-envelope]')).toHaveClass(/invisible/, { timeout: 20_000 });
	await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe('');

	const layer = page.locator('div:has(> img[data-sprig])').first();
	const translate = () => layer.evaluate((el) => getComputedStyle(el).translate);

	await page.evaluate(() => {
		document.documentElement.style.scrollBehavior = 'auto';
		window.scrollTo(0, 300);
	});
	await page.waitForFunction(() => Math.abs(window.scrollY - 300) < 2);
	await page.waitForTimeout(100);
	const before = await translate();

	// A phone toolbar retracting changes `innerHeight`. The action is meant to
	// measure against the stable small viewport height, so the offset must not
	// jump when the resize lands.
	const shrunk = await page.evaluate(() => {
		Object.defineProperty(window, 'innerHeight', { configurable: true, value: 640 });
		window.dispatchEvent(new Event('resize'));
		return window.innerHeight;
	});
	expect(shrunk).toBe(640);
	await page.waitForTimeout(100);

	expect(await translate()).toBe(before);
});

test('music toggle mounts after reveal', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('button', { name: 'Open the invitation' }).click();
	const toggle = page.getByRole('button', { name: /background music/i });
	await expect(toggle).toBeVisible({ timeout: 10_000 });
	await toggle.click();
});

test.describe('mobile', () => {
	test.use({ viewport: { width: 375, height: 812 } });

	test('hero renders and reveal works', async ({ page }) => {
		await page.goto('/');
		await page.getByRole('button', { name: 'Open the invitation' }).click();
		await expect(page.getByText('Save the date')).toBeVisible({ timeout: 10_000 });
	});
});

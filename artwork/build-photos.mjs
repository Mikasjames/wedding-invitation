#!/usr/bin/env node
/**
 * Responsive derivatives of the two keepsake photos.
 *
 * Sources live in artwork/photos/ and are never published: static/ is served
 * verbatim, and the 2048px originals would ride along beside their own
 * derivatives. candidate_1.jpg is kept as an alternate and is not built.
 *
 * Usage:
 *   node artwork/build-photos.mjs
 *
 * Requires ImageMagick 7 (`magick`) on PATH. Every output is stripped of EXIF
 * and rendered from the source in one pass at each width, so re-running from
 * the same sources reproduces the same files.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const here = import.meta.dirname;
const sourceDir = join(here, 'photos');
const outDir = join(here, '..', 'static', 'images', 'photos');

/** Output basenames and their source files. */
const PHOTOS = [
	{ name: 'portrait', source: 'hero.jpg' },
	{ name: 'interlude', source: 'candidate_2.jpg' }
];

/** Keep in step with ResponsivePhoto.svelte's default widths. */
const WIDTHS = [480, 960, 1440, 2048];

/**
 * AVIF and WebP carry almost every modern view; the JPEG is the fallback for
 * old in-app browsers and is compressed harder because it is rarely chosen.
 */
const FORMATS = [
	{ ext: 'avif', args: ['-quality', '50'] },
	{ ext: 'webp', args: ['-quality', '78', '-define', 'webp:method=6'] },
	{
		ext: 'jpg',
		args: ['-quality', '70', '-interlace', 'Plane', '-sampling-factor', '4:2:0']
	}
];

mkdirSync(outDir, { recursive: true });

for (const photo of PHOTOS) {
	const source = join(sourceDir, photo.source);

	for (const width of WIDTHS) {
		for (const { ext, args } of FORMATS) {
			const out = join(outDir, `${photo.name}-${width}.${ext}`);
			execFileSync('magick', [
				source,
				'-resize',
				`${width}x>`,
				'-strip',
				...args,
				out
			]);
			const kb = (statSync(out).size / 1024).toFixed(0);
			console.log(`${photo.name}-${width}.${ext}  ${kb} KB`);
		}
	}
}

console.log(`wrote ${PHOTOS.length * WIDTHS.length * FORMATS.length} files to static/images/photos`);

#!/usr/bin/env node
/**
 * Responsive derivatives of the three keepsake photos.
 *
 * Sources live in artwork/photos/ and are never published: static/ is served
 * verbatim, and the 2048px originals would ride along beside their own
 * derivatives. candidate_2.jpg is kept as an alternate and is not built.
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

/** Keep in step with ResponsivePhoto.svelte's default widths. */
const WIDTHS = [480, 960, 1440, 2048];

/**
 * A 4:5 crop of a 3:2 source is 1092x1365. 1080 is just under that crop's
 * native width; wider variants cannot add detail.
 */
const TALL_WIDTHS = [480, 720, 960, 1080];

/** Output basenames, their source files, and optional crop/width overrides. */
const PHOTOS = [
	{ name: 'portrait', source: 'hero.jpg' },
	{ name: 'interlude', source: 'candidate_1.jpg' },
	{
		// The third keepsake is shown as a centred 4:5 portrait, so only the
		// visible crop is built (not a 3:2 set).
		name: 'garden',
		source: 'candidate_3.jpg',
		crop: ['-gravity', 'center', '-crop', '1092x1365+0+0', '+repage'],
		widths: TALL_WIDTHS
	}
];

/**
 * Mobile shows the interlude as a 4:5 crop anchored to the right edge. Serving
 * the full 3:2 file there made object-cover scale it 1.875x while clipping half
 * of it away, so the browser requested a 960px file for a ~590 CSS px render.
 * These derivatives ship only the visible right-hand 4:5 region at widths sized
 * for the box itself.
 */
const TALL = {
	name: 'interlude-tall',
	source: 'candidate_1.jpg',
	crop: ['-gravity', 'East', '-crop', '1092x1365+0+0', '+repage'],
	widths: TALL_WIDTHS
};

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

function build(photo, width) {
	const source = join(sourceDir, photo.source);

	for (const { ext, args } of FORMATS) {
		const out = join(outDir, `${photo.name}-${width}.${ext}`);
		execFileSync('magick', [
			source,
			...(photo.crop ?? []),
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

for (const photo of PHOTOS) {
	for (const width of photo.widths ?? WIDTHS) build(photo, width);
}

for (const width of TALL.widths) build(TALL, width);

const files =
	(PHOTOS.reduce((total, photo) => total + (photo.widths ?? WIDTHS).length, 0) +
		TALL.widths.length) *
	FORMATS.length;
console.log(`wrote ${files} files to static/images/photos`);

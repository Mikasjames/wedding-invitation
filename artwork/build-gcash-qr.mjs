#!/usr/bin/env node
/**
 * Rebuilds `static/images/gcash-qr.png` from `artwork/gcash-qr-source.jpg`.
 *
 * The screenshot is the source of truth for the payment payload, but it is not
 * shipped as-is: its modules are a resampled JPEG and do not survive browser
 * rescaling reliably. The payload is decoded and re-encoded at ECC H, then the
 * InstaPay badge is lifted from the screenshot and composited back on at the
 * same size relative to the modules, so the result reads like the original.
 *
 * Requires ImageMagick (`magick`), zbar (`zbarimg`) and qrencode.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('./gcash-qr-source.jpg', import.meta.url));
const output = fileURLToPath(new URL('../static/images/gcash-qr.png', import.meta.url));

/** Pixels per module and error-correction level in the rebuilt symbol. */
const MODULE = 10;
const ECC = 'H';

/** The source screenshot's symbol is 508px across 57 modules. */
const SOURCE_MODULE = 508 / 57;

/**
 * Badge measurements, in the source screenshot's pixels.
 *
 * The white rounded square around the InstaPay mark is ~15 modules wide. The
 * crop is the mark plus a few pixels of its own white background, kept inside
 * the badge so no QR modules from the screenshot are carried across.
 */
const BADGE_MODULES = 15;
const BADGE_RADIUS_MODULES = 1.4;
const LOGO = { x: 459, y: 594, w: 120, h: 109 };

const symbol = 650;
const centre = symbol / 2;
const badge = Math.round(BADGE_MODULES * MODULE);
const radius = Math.round(BADGE_RADIUS_MODULES * MODULE);
const logoWidth = Math.round(LOGO.w * (MODULE / SOURCE_MODULE));
const logoHeight = Math.round(LOGO.h * (MODULE / SOURCE_MODULE));

const work = mkdtempSync(join(tmpdir(), 'gcash-qr-'));
const qrPath = join(work, 'qr.png');
const logoPath = join(work, 'instapay.png');
const outputTemp = `${output}.tmp.png`;

try {
	const payload = execFileSync('zbarimg', ['--quiet', '--raw', source], {
		encoding: 'utf8'
	}).replace(/\n$/, '');

	if (!payload) throw new Error(`${source} does not decode to a QR payload`);

	execFileSync(
		'qrencode',
		['-t', 'PNG', '-l', ECC, '-s', String(MODULE), '-m', '4', '-o', qrPath],
		{ input: payload }
	);

	execFileSync('magick', [
		source,
		'-crop',
		`${LOGO.w}x${LOGO.h}+${LOGO.x}+${LOGO.y}`,
		'+repage',
		'-resize',
		`${logoWidth}x${logoHeight}!`,
		'-fuzz',
		'8%',
		'-fill',
		'white',
		'-opaque',
		'white',
		logoPath
	]);

	execFileSync('magick', [
		qrPath,
		'-fill',
		'white',
		'-draw',
		`roundrectangle ${centre - badge / 2},${centre - badge / 2} ${centre + badge / 2},${centre + badge / 2} ${radius},${radius}`,
		logoPath,
		'-gravity',
		'center',
		'-composite',
		'-strip',
		outputTemp
	]);

	const rebuilt = execFileSync('zbarimg', ['--quiet', '--raw', outputTemp], {
		encoding: 'utf8'
	}).replace(/\n$/, '');

	if (rebuilt !== payload) throw new Error('the rebuilt QR does not encode the source payload');

	renameSync(outputTemp, output);
} finally {
	rmSync(work, { recursive: true, force: true });
	rmSync(outputTemp, { force: true });
}

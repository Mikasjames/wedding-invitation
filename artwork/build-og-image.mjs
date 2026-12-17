import { Resvg } from '@resvg/resvg-js';
import { execFileSync } from 'node:child_process';
import {
	copyFileSync,
	mkdirSync,
	mkdtempSync,
	rmSync,
	writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { wedding } from '../src/lib/lib/wedding.ts';

/**
 * The card social apps show when the invitation is shared.
 *
 * The names, date and city come from `wedding.ts` rather than being restated
 * here. They used to be restated: this file said "Saturday, 12 June 2027" while
 * the ceremony is on 9 February, so every link previewed a wedding four months
 * after it happened. A generated asset that keeps its own copy of the config is
 * a second source of truth, and this one had already drifted.
 *
 * The close-up portrait carries the card as a thumbnail; the ivory panel keeps
 * the site's type and palette readable even when the preview is tiny. Output is
 * JPEG rather than PNG because messaging apps accept it everywhere and a PNG
 * photographic card would be several times larger.
 *
 * Node strips the types from `wedding.ts`, so this stays a single `node` command
 * with no build step — the same convention as the other scripts in this folder.
 * Requires ImageMagick 7 (`magick`) and `woff2_decompress` (woff2 package).
 */
const escapeXml = (text) =>
	text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

const root = join(import.meta.dirname, '..');
const photoPath = join(import.meta.dirname, 'photos', 'hero.jpg');

/** 760x630 crop of the close-up; centred keeps both faces inside the panel seam. */
const photo = execFileSync('magick', [
	photoPath,
	'-resize',
	'760x630^',
	'-gravity',
	'center',
	'-extent',
	'760x630',
	'-strip',
	'-quality',
	'80',
	'-sampling-factor',
	'4:2:0',
	'jpg:-'
]);
const photoUri = `data:image/jpeg;base64,${photo.toString('base64')}`;

/**
 * resvg reads TTF but not WOFF2, and the variable faces' default instance is
 * the Light / Thin cut. The OG panel is set in Light on purpose, so the
 * unpacked defaults are the right weight here without a variable-axis pass.
 */
const fontSources = [
	'node_modules/@fontsource/pinyon-script/files/pinyon-script-latin-400-normal.woff2',
	'node_modules/@fontsource-variable/cormorant-garamond/files/cormorant-garamond-latin-wght-italic.woff2',
	'node_modules/@fontsource-variable/cormorant-garamond/files/cormorant-garamond-latin-wght-normal.woff2'
];
const fontDir = mkdtempSync(join(tmpdir(), 'og-fonts-'));
let fontFiles;
try {
	fontFiles = fontSources.map((source) => {
		const copied = join(fontDir, basename(source));
		copyFileSync(join(root, source), copied);
		execFileSync('woff2_decompress', [copied]);
		return copied.replace(/\.woff2$/, '.ttf');
	});

	const [firstName, ...rest] = wedding.names.split(' & ');
	const secondName = rest.join(' & ');

	const svg = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
	<defs>
		<linearGradient id="photo-wash" x1="0" y1="0" x2="1" y2="1">
			<stop offset="0" stop-color="#ebded5" stop-opacity="0.12"/>
			<stop offset="0.55" stop-color="#ebded5" stop-opacity="0"/>
			<stop offset="1" stop-color="#3e4854" stop-opacity="0.16"/>
		</linearGradient>
		<linearGradient id="seam" x1="0" y1="0" x2="1" y2="0">
			<stop offset="0" stop-color="#ebded5" stop-opacity="0"/>
			<stop offset="1" stop-color="#ebded5" stop-opacity="1"/>
		</linearGradient>
	</defs>

	<rect width="1200" height="630" fill="#ebded5"/>
	<image x="0" y="0" width="760" height="630" preserveAspectRatio="xMidYMid slice" href="${photoUri}"/>
	<rect x="0" y="0" width="760" height="630" fill="url(#photo-wash)"/>
	<rect x="730" y="0" width="30" height="630" fill="url(#seam)"/>
	<rect x="760" y="0" width="440" height="630" fill="#ebded5"/>

	<rect x="782" y="22" width="396" height="586" fill="none" stroke="#74838f" stroke-width="1.5" opacity="0.5"/>

	<g stroke="#74838f" stroke-width="1.25" opacity="0.65">
		<line x1="888" y1="128" x2="952" y2="128"/>
		<line x1="1008" y1="128" x2="1072" y2="128"/>
	</g>
	<path d="M980 120l2.6 8 8 2.6-8 2.6-2.6 8-2.6-8-8-2.6 8-2.6Z" fill="#cdb59b" opacity="0.95"/>

	<!--
		Pinyon Script's swashes put the ink of each line a different distance
		right of its advance box, so a plain text-anchor="middle" reads as
		off-centre beside the ornaments. These x values and baselines were
		measured from the rendered ink bounds: both lines centre on panel x=980
		and sit evenly between the two ornaments.
	-->
	<text x="968" y="270" text-anchor="middle" font-family="Pinyon Script" font-size="84" fill="#3e4854">${escapeXml(firstName)}</text>
	<text x="959" y="354" text-anchor="middle" font-family="Pinyon Script" font-size="84" fill="#3e4854">${secondName ? `&amp; ${escapeXml(secondName)}` : ''}</text>

	<g stroke="#74838f" stroke-width="1.25" opacity="0.65">
		<line x1="888" y1="424" x2="952" y2="424"/>
		<line x1="1008" y1="424" x2="1072" y2="424"/>
	</g>
	<path d="M980 416l2.6 8 8 2.6-8 2.6-2.6 8-2.6-8-8-2.6 8-2.6Z" fill="#cdb59b" opacity="0.95"/>

	<text x="980" y="484" text-anchor="middle" font-family="Cormorant Garamond Light" font-style="italic" font-size="33" fill="#55636e">${escapeXml(wedding.dateLabel)}</text>
	<text x="980" y="535" text-anchor="middle" font-family="Cormorant Garamond Light" font-size="20" letter-spacing="3.5" fill="#5f6d78">${escapeXml(wedding.city.toUpperCase())}</text>
</svg>`;

	const resvg = new Resvg(svg, {
		font: {
			fontFiles,
			loadSystemFonts: false,
			defaultFontFamily: 'Cormorant Garamond Light'
		}
	});

	const png = resvg.render().asPng();
	const outDir = join(root, 'static', 'images');
	mkdirSync(outDir, { recursive: true });
	const outPath = join(outDir, 'og.jpg');
	execFileSync(
		'magick',
		[
			'png:-',
			'-strip',
			'-quality',
			'82',
			'-sampling-factor',
			'4:2:0',
			'-interlace',
			'Plane',
			outPath
		],
		{ input: png }
	);
	console.log(`wrote static/images/og.jpg (${wedding.dateLabel})`);
} finally {
	rmSync(fontDir, { recursive: true, force: true });
}

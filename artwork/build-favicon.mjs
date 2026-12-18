import { Resvg } from '@resvg/resvg-js';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * Turns the hand-authored `artwork/favicon.svg` into everything browsers and
 * home screens ask for:
 *
 *   static/favicon.svg            modern browsers, scales to any DPR
 *   static/favicon.ico            16/32/48 fallback, old browsers and Safari
 *   static/apple-touch-icon.png   180px opaque, so iOS does not fill alpha black
 *
 * `artwork/favicon.svg` stays the single source of truth; the three outputs are
 * rebuilt from it. Requires `magick` (ImageMagick 7) for the ICO container and
 * the touch icon's ivory field. Run from the repo root:
 *
 *   node artwork/build-favicon.mjs
 */
const root = join(import.meta.dirname, '..');
const outDir = join(root, 'static');
const src = readFileSync(join(import.meta.dirname, 'favicon.svg'), 'utf8');

/** The ivory field behind the touch icon, from `src/app.css`. */
const IVORY = '#ebded5';

/** iOS masks the corners itself and shrinks visually if the art hugs the edge. */
const TOUCH_SIZE = 180;
const TOUCH_MARK = 132;

function renderPng(svg, width) {
	return new Resvg(svg, {
		fitTo: { mode: 'width', value: width },
		// The SVG already carries its own fill/stroke colours; no system fonts.
		font: { loadSystemFonts: false }
	})
		.render()
		.asPng();
}

mkdirSync(outDir, { recursive: true });

// The SVG is served verbatim, so the published copy is the authored source.
writeFileSync(join(outDir, 'favicon.svg'), src);

const tmp = mkdtempSync(join(tmpdir(), 'favicon-'));
try {
	// Multi-resolution ICO: 16 for tabs, 32 for HiDPI tabs, 48 for shortcuts.
	const icoSizes = [16, 32, 48];
	const icoPngs = icoSizes.map((size) => {
		const path = join(tmp, `favicon-${size}.png`);
		writeFileSync(path, renderPng(src, size));
		return path;
	});
	execFileSync('magick', [...icoPngs, join(outDir, 'favicon.ico')]);

	// Opaque ivory square: transparency would turn black inside iOS's icon mask.
	const markPath = join(tmp, 'touch-mark.png');
	writeFileSync(markPath, renderPng(src, TOUCH_MARK));
	execFileSync('magick', [
		'-size',
		`${TOUCH_SIZE}x${TOUCH_SIZE}`,
		'xc:' + IVORY,
		markPath,
		'-gravity',
		'center',
		'-composite',
		'-strip',
		'PNG24:' + join(outDir, 'apple-touch-icon.png')
	]);
} finally {
	rmSync(tmp, { recursive: true, force: true });
}

console.log('wrote static/favicon.svg');
console.log('wrote static/favicon.ico (16, 32, 48)');
console.log(`wrote static/apple-touch-icon.png (${TOUCH_SIZE}x${TOUCH_SIZE}, ${IVORY})`);

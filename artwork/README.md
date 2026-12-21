# artwork/

Source illustrations and the pipeline that turns them into what the site ships.

Nothing in here is published. `static/` is served verbatim, so the VTracer
originals sitting in it would have been deployed alongside the derivatives —
932 KB of unused source on a wedding invitation.

## The pipeline

```
artwork/plant_N.svg          VTracer output, ~330 KB each, 149-222 colours
  -> node artwork/build-plants.mjs     single ink, transparent, viewBox added
  -> pnpm dlx svgo --config artwork/svgo.config.mjs -f static/plants
static/plants/plant_N.svg    ~110 KB each, 1 colour + fill-opacity

artwork/seal-grey.svg        VTracer greyscale trace, 745 KB, 60 greys
artwork/seal-name.svg        VTracer trace of the monogram, 19 KB, 3 paths
  -> node artwork/build-seal.mjs       cream ramp, 16 fills, monogram baked in
  -> pnpm dlx svgo --config artwork/svgo-trace.config.mjs static/seal.svg
static/seal.svg              118 KB

  -> node artwork/build-lace.mjs       seamless tile, 55 KB
  -> pnpm dlx svgo --config artwork/svgo-trace.config.mjs static/lace.svg
static/lace.svg              18 KB

artwork/names.svg            VTracer trace of the names, 3371x2269, 17 paths
  -> node artwork/build-names.mjs       single ink, transparent, cropped to ink
  -> pnpm dlx svgo --config artwork/svgo-trace.config.mjs static/names.svg
static/names.svg             6.2 KB

artwork/favicon.svg          hand-authored wax-seal ampersand source
  -> node artwork/build-favicon.mjs   SVG copy + ICO (16/32/48) + 180px touch icon
static/favicon.svg           5.9 KB
static/favicon.ico           16/32/48, 15 KB
static/apple-touch-icon.png  180x180, opaque ivory, 9 KB

artwork/gcash-qr-source.jpg  GCash "My QR" screenshot, 1036x2000
  -> node artwork/build-gcash-qr.mjs  decode, re-encode, re-composite badge
static/images/gcash-qr.png   650x650, 57 modules + badge, 27 KB

artwork/photos/hero.jpg                close-up portrait source, 2048x1365
artwork/photos/candidate_1.jpg         wide interlude source, 2048x1365
artwork/photos/candidate_3.jpg         garden keepsake source, 2048x1365
artwork/photos/candidate_2.jpg         unused alternate, kept out of static/
  -> node artwork/build-photos.mjs     resize x 480/960/1440/2048 (+ 4:5 tall
                                       interlude crop x 480/720/960/1080;
                                       garden centre 4:5 crop x 480/720/960/1080),
                                       strip EXIF
static/images/photos/{portrait,interlude}-{width}.{avif,webp,jpg}
static/images/photos/interlude-tall-{width}.{avif,webp,jpg}
static/images/photos/garden-{width}.{avif,webp,jpg}
  -> node artwork/build-og-image.mjs   photo + ivory type panel, 1200x630
static/images/og.jpg           JPEG, ~98 KB
```

All steps are idempotent: re-running them from the originals reproduces the
committed output byte for byte. Verified, not assumed.

## The photos

The four 2048x1365 originals live in `artwork/photos/` so they are not
published alongside their own derivatives. `build-photos.mjs` builds the three
in use — `hero.jpg` as the framed portrait, `candidate_1.jpg` as the wide
interlude and `candidate_3.jpg` as the garden keepsake paired beside it — in
AVIF, WebP and JPEG. The portrait and interlude ship at 480 / 960 / 1440 / 2048;
the cropped sets are described below. Candidate 2 is kept as an alternate and
deliberately not built.

`ResponsivePhoto.svelte` renders the `<picture>` with those widths, so keep the
two lists in step. The portrait is eager with `fetchpriority="low"` (ready when
the envelope opens, not competing with the seal); the interlude is lazy. The
section wrappers own the crop and mat, and the component applies the subtle
desaturation/warm grade that helps the garden greens sit beside the palette.

Below `sm` the interlude is shown as a 4:5 crop anchored to the right edge.
Serving the 3:2 file there made `object-cover` scale it 1.875x while clipping
half away, so the browser picked a 960px file for a ~590 CSS px render and the
couple looked soft. `build-photos.mjs` therefore also crops the right-hand 4:5
region (1092x1365, east gravity) into `interlude-tall-{480,720,960,1080}` and
`Interlude.svelte` serves that set below 640px via `<source media>`. 1080 is
just under the crop's native width — wider variants cannot add detail. The
desktop `sizes` stays honest because the tall box has the image's own aspect.

`candidate_3.jpg` is an environmental portrait with the couple centred in only
the middle of the frame, so the interlude's right-anchored crop would clip the
woman. It ships as a **centre 4:5 crop at every viewport** (1092x1365, also
480/720/960/1080) and has no 3:2 set. From `lg` up, `Interlude.svelte` pairs it
beside the wide interlude at matching height, filling the wider container; below
`lg` the two stack and the garden portrait is centred. `ResponsivePhoto` reserves
its 1092x1365 proportions.

`build-og-image.mjs` crops `hero.jpg` into the 1200x630 share card, sets the
names/date/city from `wedding.ts`, and writes `static/images/og.jpg`. It
unpacks the WOFF2 faces with `woff2_decompress` into a temp directory because
resvg reads TTF only; the variable fonts' default Light/Thin instances are the
intended weights for the card. JPEG rather than PNG keeps the photographic card
around 100 KB and acceptable to every social preview crawler.

## Two svgo configs, on purpose

`svgo.config.mjs` runs at `floatPrecision: 2`, which is right for the plants.
The seal renders at a maximum of 232px from a 432-unit canvas and the lace is
line art, so integer coordinates are well inside a device pixel at every size
the site uses. `svgo-trace.config.mjs` runs the traced assets at
`floatPrecision: 0` and keeps the `viewBox`; that alone takes the seal from
745 KB to 118 KB. Dropping precision to 1 instead gives 227 KB — the savings are
almost entirely in the fractional tail of the path data.

## The wax seal

`seal.svg` is the cream wax seal on the envelope reveal. It is a VTracer trace,
so like the plants it arrives as fills only, with no `viewBox`.

The 60 greys are not colour, they are **relief** — the trace encodes light from
the upper left, and the greys are its shading. That makes retinting almost free:
`build-seal.mjs` maps the luminance range onto a cream ramp (`INK_LO` to
`INK_HI`) rather than substituting a hue, so every shadow and highlight in the
pressed sprig survives the recolour. Quantising to `LEVELS` (22) collapses the
60 greys to 16 fills with no visible banding at display size.

**The source is `seal-grey.svg`, not `seal.svg`.** The red wax original is still
here as the archival source, but building from it is worse: it carries the
near-white full-canvas backdrop that the plant pipeline drops, and its
luminance range is compressed enough that the cream version washes out. The
greyscale retrace has no backdrop and better tonal separation. Verified by
rendering both.

Both `<g>` wrappers are left in place. The first carries
`transform="scale(0.25)"` and holds a single path; the second carries the fill
that 614 paths inherit. Stripping the tags to flatten the document unbalances the
markup and drops that scale, which moves the whole seal off-canvas.

## The monogram

`seal-name.svg` is the script monogram pressed into the face of the seal, and it
is **baked into `seal.svg` rather than laid over it as a second `<img>`**. Both
reveals already load that one file, so baking it costs no extra request on the
first paint and needs no component or CSS changes at all — positioning, the
`.seal-wax` drop-shadow and both breakpoints' sizing all keep working untouched.

**Its coordinates are pre-multiplied into seal space, not placed under a
`scale()`.** Both render identically, because `floatPrecision: 0` rounds the path
data to whole seal units either way — measured at 4 differing pixels out of 32000
at the seal's largest render size — but pre-scaling is **9 KB smaller**, since it
turns the source's 4-digit numbers into 2- and 3-digit ones. It also leaves the
monogram clear of `cleanupNumericValues` rounding a fractional `scale(0.1216)`,
and makes it ordinary seal-space geometry beside the other 589 paths.

**The monogram is appended to `body` after it is built, not folded into the
string the re-ink pass rewrites.** That is harmless today only by luck: neither
monogram colour is one of the 16 ramp values, so `reink` falls through to its
`?? match` and preserves them. Pick a `MONOGRAM_INK` or `MONOGRAM_HI` that *does*
collide with the cream ramp and it is silently re-mapped to a wax tone.

**The monogram is pressed in two passes, not filled once.** A flat darker fill
buys the legibility but reads as a label sitting on the wax; a real impression
has a lit far wall, and that rim is what keeps the darker ink reading as pressed.
The relief in this trace is lit from the upper left, so the lit wall is the
**down-right** one: `MONOGRAM_HI` goes down and right, `MONOGRAM_INK` on top of
it, and the rim shows on the down-right edge alone. Cost is **1.4 KB** — the
monogram's path data twice.

**The rim offset is a whole number of seal units, and rides on the path
`transform`.** Below about 2 units it is sub-pixel at every size the seal renders
at, and `floatPrecision: 0` rounds anything finer away regardless. It must never
be folded into the path data either: svgo emits *relative* commands, and adding a
constant to every number pair in a relative path is not a translation — it renders
as a solid rectangle.

**The scale is only safe because the path uses `M`, `C` and `Z`, and the build
guards that.** A blanket multiply over the coordinates would destroy an
elliptical arc, whose radii, rotation and two flags are not all lengths. Re-tracing
the monogram is exactly the change that would introduce one.

`NEAR_WHITE_MIN` is the names' `0xD0`, and this trace needs it twice over: it has
the usual full-canvas backdrop, **and** a near-white swash sitting *inside* the
descender of the `L`. Dropped, both are the smudge failure described above.

The build **throws** rather than emitting a seal with no monogram, so a missing
`seal-name.svg` cannot quietly ship a blank wax face.

## The lace

`lace.svg` is the botanical texture on the envelope paper, and it is generated,
not traced. `build-lace.mjs` seeds a PRNG and lays down sprigs and five-petal
blossoms on a `TILE`-sized square, so the pattern is reproducible and there is no
binary asset to keep around.

**Seamlessness is handled by wrap-aware duplication.** Each motif is emitted once
per offset that can actually overlap the tile — a motif near an edge is written
again at `±TILE` on the axes where it would otherwise be clipped. Blindly drawing
all nine copies tripled the file; the reach test keeps it to 55 KB.

The tile is black on transparent. The envelope draws it twice at slightly
different offsets — once dark, once inverted to white — which is what turns a
flat pattern into an emboss, and CSS owns the strength. That is the reason the
colour is baked here even though the lace is pure decoration: a `background-image`
in an `<img>`-less context cannot inherit anything either.

## The favicon

`favicon.svg` is not traced: it is the one hand-authored vector here. The mark
is a wax seal in deep slate (`#3e4854`) with the couple's ampersand in cream
(`#ebded5`), a champagne ring and a four-point sparkle with two dots of
confetti. It is the only place the ampersand appears on its own, and it ties
the tab to the seal a guest breaks to open the envelope.

**The ampersand is Cormorant Garamond italic's, not Pinyon Script's.** The
hero names and the wax-seal monogram use Pinyon, so its ampersand was the
obvious first choice, but at 16px that glyph is a loop and a diagonal slash
with nothing joining them — it reads as a ribbon, not an `&`. Cormorant's
italic ampersand keeps an open counter and a recognisable diagonal at 16px,
and Cormorant Garamond is already the site's display face. The cream fill has
a matching stroke painted behind it (`paint-order="stroke"`) to thicken the
hairlines for small sizes without closing the counter.

The seal silhouette is a closed Catmull-Rom curve through `R + A cos(8θ)`,
which gives the gentle eight-lobed wax edge rather than a perfect circle. The
sparkle is placed inside the ring so its champagne fill sits on slate and
stays visible on both light and dark browser tabs.

Three files ship from the one source, rebuilt by `node artwork/build-favicon.mjs`:

- `static/favicon.svg` — served verbatim for modern browsers.
- `static/favicon.ico` — 16, 32 and 48 packed into one ICO with ImageMagick.
- `static/apple-touch-icon.png` — 180px opaque ivory field (`#ebded5`) with the
  seal rendered at 132px and centred. iOS fills transparent corners with black,
  so this one must never go back to a transparent background.

All three are linked once from `src/app.html`; routes do not carry their own
icon tags, so a new page cannot forget the favicon. Requires ImageMagick
(`magick`). Rebuild with:

```sh
node artwork/build-favicon.mjs
```

The build is byte-for-byte idempotent. When retuning, check the mark at 16px on
both light and dark tab backgrounds before judging the 180px version — the
small render is the one that decides whether the ampersand survives.

## Why the originals need rewriting

VTracer vectorises a raster, so it emits **fills only** — there is not a single
`stroke` in any of these files. The line art is drawn as filled polygons, and
the gaps between the strokes are filled near-white. One of those near-white
paths is a full-canvas backdrop, so each file renders as gold art sitting on a
cream rectangle. Verified by rendering on rose and on plum: the box shows.

Two further problems, both fixed in `build-plants.mjs`:

- **Colour noise.** 149-222 unique colours per file, from quantising a
  photograph. A handful of golds would cover it. Every surviving fill is
  rewritten to inherit one ink, with `fill-opacity` carrying the original tone,
  so the tonal relationships survive and the palette collapses to one colour.
- **No `viewBox`.** Just `width`/`height`, which will not scale cleanly.

## Two judgement calls worth knowing about

**Near-white fills are dropped rather than made transparent.** Anything with
`min(R,G,B) >= 0xEF` goes — the backdrop, but also the small highlights
between strokes. Keeping them would be actively wrong: they are invisible on
ivory, and re-inking them turns them into visible gold smudges. The interior
shading that gives the petals their modelling (`#E9DEBD` and darker) is well
below the threshold and is preserved.

**The ink is `#CFB76F`, the source's own gold — not `--color-gold-deep`.**
That token was deepened to `#7a5a20` for text contrast against the rose field,
and that is the right call for type. At hairline stroke width it is the wrong
one: it renders the line art as heavy bronze and fills the petals in solid.
Tested against four candidates; the source gold preserves the delicacy.

The opacity curve is gamma 1.6, not linear. The darkness histogram is bunched at
0.10-0.15 (the pale interior washes), so a linear map lands the bulk of the
paths near 0.5 opacity and the petals read blotchy.

## Why the colour is baked into the file

It is a `fill` presentation attribute on the root `<svg>`, **not**
`currentColor`. These load via `<img>`, and an SVG in an `<img>` is a separate
document that cannot inherit the page's `color` — `currentColor` there renders
black. Inlining the SVG would work, but it would put ~110 KB of path data into
the prerendered HTML, on the page we just made fast.

The names are the exception that proves the rule would be wrong to extend
here. At 6.2 KB inlining costs nothing, so `names.svg` could carry
`currentColor` and follow the page ink. It is still baked, because the hero
renders it through the same `<img>` as everything else and there is no second
code path to keep honest for one asset.

The trade-off: CSS can set size, position and opacity, but not the colour.
Retinting means editing `INK` in `build-plants.mjs` and re-running.

## Re-tuning

Edit the constants at the top of `build-plants.mjs` — `INK`,
`OPACITY_FLOOR`, `OPACITY_GAMMA` — then run both commands. Render the result on
rose and on plum as well as ivory; the transparency bug was invisible on the
background the art actually shipped against, which is the whole reason to check
it on the ones it does not.

For the seal, `INK_LO` / `INK_HI` set the ramp and `LEVELS` the quantisation. For
the lace, `TILE`, `SPRIG_COUNT` and `BLOSSOM_COUNT` set the density, and `SEED`
fixes which pattern you get — change it to reshuffle the whole tile. For the
names, `INK` is the single colour and `NEAR_WHITE_MIN` is the cut-off.

For the monogram on the seal, `MONOGRAM_INK` is the deboss and `MONOGRAM_W` its
width in seal units — `MONOGRAM_CX` / `MONOGRAM_CY` place it, and the height
follows from the source's aspect. `MONOGRAM_HI` is the rim and `MONOGRAM_LIT` how
far down and right it sits. `MONOGRAM_INK` sits well below `INK_LO` — it is a
shadow tone, not a wax tone — and it only reads as pressed because the
`MONOGRAM_HI` pass puts a lit edge on the far side. Darken it further and it
becomes ink sitting on top of the wax. Neither monogram colour may collide with
one of the cream ramp's 16 values, or the re-ink pass will eat it.

## The hero names

`names.svg` is the hero wordmark, traced from the same script the site sets its
names in. It arrives with the two usual VTracer problems — a near-white
full-canvas backdrop and pale fills between the strokes — plus a lot of dead
canvas: the ink occupies 25% of the 3371x2269 source. `build-names.mjs` drops
the backdrop, re-inks every surviving path to one colour, and crops the viewBox
to the ink, which is what takes it from 41 KB to 6.2 KB.

**`NEAR_WHITE_MIN` is `0xD0`, not the plants' `0xEF`, and the difference
matters.** Unlike the plants, this is a flat script trace with no interior
shading: the ink sits at luminance 73-120 and the highlights jump to 212-232,
with nothing in between. At `0xEF` the four paths in that 212-232 band survive
the cut and are re-inked into solid blobs — the exact smudge failure described
above, and the reason the cut has to sit below the band rather than above it.

**The crop is computed from the bezier control points**, which overshoot the
curve rather than understate it. The box is at most a unit or two larger than
the true ink, so it never clips, and it keeps the script independent of any
hand-measured numbers.

## The GCash QR

`gcash-qr-source.jpg` is the GCash "My QR" screenshot the couple supplied. The
screenshot is the archived source, but it is **not** what the site ships.

`static/images/gcash-qr.png` is rebuilt by `build-gcash-qr.mjs`, which:

1. decodes the screenshot's payload with `zbarimg`,
2. re-encodes it with `qrencode` at ECC level H, 10px per module and the
   standard four-module quiet zone (version 10, 650x650),
3. lifts the InstaPay badge out of the screenshot and composites it back on,
4. decodes the result again and refuses to write it if the payload differs.

**The symbol is re-encoded because the screenshot does not survive rescaling.**
Its modules are the output of a resampled JPEG, so their edges are soft and
uneven. Cropped and binarised, it still decoded at full size, but browser
rescales failed `zbar` at many of the size/DPR combinations tested between 176
and 260 CSS pixels. The re-encoded symbol decoded at every one. A phone camera
is more forgiving than `zbar`, but the QR is the one image on the page that has
to work, so it is not worth spending that margin.

**The badge is composited back rather than dropped.** It is part of what makes
the QR read as trustworthily GCash. The white rounded square is 15 modules
across — the screenshot's own badge, measured against its 57 modules — and the
InstaPay mark is cropped from `120x109+459+594`, which is the mark plus a little
of its white background. That crop is deliberately kept inside the badge, so no
QR modules from the screenshot are carried over. The `-fuzz 8% -opaque white`
pass turns the screenshot's off-white JPEG background pure white before it is
pasted, otherwise a faint rectangle would show against the regenerated symbol.

With the badge in place, `zbar` needs a bilevel image to decode at some rescaled
sizes. That is a property of `zbar`'s thresholding, not of the QR: ZXing, the
decoder most phone and desktop scanner apps use, reads the raw renders at 195px
and 260px on DPR 1, 2 and 3, with the page's grain overlay in place. Keep both
checks — `zbar` on the native file, ZXing on the rendered page — when changing
the badge size or the display size. The payload check in the build runs on the
native 650px file, before any rescaling.

Requires ImageMagick, `zbarimg` and `qrencode`. Rebuild with:

```sh
node artwork/build-gcash-qr.mjs
```

Then confirm the rebuilt file and the screenshot still carry the same payload:

```sh
zbarimg --quiet --raw static/images/gcash-qr.png | tr -d '\n' \
  | diff - <(zbarimg --quiet --raw artwork/gcash-qr-source.jpg | tr -d '\n')
```

Replacing the QR means replacing `gcash-qr-source.jpg`. If the new screenshot
frames the badge differently, update `LOGO` and `BADGE_MODULES` at the top of
the script — the comment there explains the measurements. The rendered symbol
must stay black on white. Do not tint it with the page palette.

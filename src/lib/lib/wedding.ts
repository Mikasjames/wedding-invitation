/** Tanza, Cavite. UTC+8 all year — the Philippines has no DST, so a fixed
 *  offset is exact. Written out rather than left as a bare local-time string,
 *  which resolves to a different instant on every guest's machine. */
const TIME_ZONE = 'Asia/Manila';

const start = new Date('2027-02-09T15:00:00+08:00');

/** Always in Philippine time, whatever the guest's own zone. The ceremony
 *  happens there, not where they happen to be reading. */
function inManila(date: Date, options: Intl.DateTimeFormatOptions): string {
	return new Intl.DateTimeFormat('en-GB', { ...options, timeZone: TIME_ZONE }).format(date);
}

/** `en-GB` is pinned so the order stays "9 February" rather than "February 9"
 *  on a guest whose locale would otherwise reorder it. */
const dateLabel = inManila(start, {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
	year: 'numeric'
});

/** Intl has no option for "02 · 09 · 2027", so assemble it from the parts. */
const shortParts = new Intl.DateTimeFormat('en-GB', {
	day: '2-digit',
	month: '2-digit',
	year: 'numeric',
	timeZone: TIME_ZONE
}).formatToParts(start);

function part(type: Intl.DateTimeFormatPartTypes): string {
	const found = shortParts.find((p) => p.type === type);
	if (!found) throw new Error(`missing ${type} in formatted date`);
	return found.value;
}

const dateShort = `${part('month')} · ${part('day')} · ${part('year')}`;

export const wedding = {
	/** Canonical origin, matching `static/CNAME`. Link scrapers such as Meta's
	 *  require absolute URLs for `og:image` and `og:url`. */
	siteUrl: 'https://lemuelandmichal.love',

	names: 'Lemuel & Michal',

	monogram: 'L & M',

	description:
		'We are getting married on 9 February 2027! Join us as we celebrate our vows, love, and a new beginning. Check your invitation for your event details and to RSVP.',

	/** The three keepsake photos, their label and alt text; see artwork/build-photos.mjs. */
	photos: {
		portraitLabel: 'With love',
		portraitAlt: 'Lemuel and Michal smiling together in a flower garden',
		interludeAlt: 'Lemuel and Michal sitting together among the flowers, smiling at the camera',
		gardenAlt: 'Lemuel and Michal standing close on a garden lawn, smiling at each other'
	},

	start,

	/**
	 * The calendar entry runs from `start` until the evening closes. Only the
	 * start is fixed by the ceremony; the end is an intentional approximation
	 * so the event shows as a block rather than a zero-minute marker.
	 */
	calendar: {
		title: "Lemuel & Michal's Wedding",
		end: new Date('2027-02-09T21:00:00+08:00'),
		zoomIntro: 'Join us online',
		invitationLabel: 'Your invitation'
	},

	dateLabel,

	dateShort,

	/** Event times are prose rather than formatted values, so the zone is
	 *  marked here for the sections that print them. */
	timeZoneLabel: 'PHT',

	city: 'Tanza, Cavite',

	/**
	 * How many guests the couple is planning for.
	 *
	 * Planning only: no guest sees it, and nothing enforces it. The dashboard
	 * compares the heads confirmed — and every seat still outstanding — against
	 * this number, so the couple can tell whether the list fits the room before
	 * invitations go out. That matters most when most households are families
	 * holding four or five seats each.
	 *
	 * `null` hides the comparison. Tentative while the count is still being
	 * settled, so change it here rather than in the dashboard.
	 */
	guestCapacity: 100 as number | null,

	ceremony: {
		name: 'The Ceremony',
		venue: 'Kingdom Hall of Jehovah\'s Witnesses, Tanza, Cavite, Philippines',
		address: 'Tanza, Cavite, Philippines'
	},

	reception: {
		name: 'The Reception',
		venue: 'Cedes Events\' Place & Catering Services, Tanza, Cavite',
		address: 'Tanza, Cavite, Philippines'
	},

	events: [
		{
			name: 'The Ceremony',
			time: '3:00 PM',
			venue: "Kingdom Hall of Jehovah's Witnesses",
			address: '9VW5+8CM, Sto. Domingo St, Tanza, Cavite',
			description: '',
			map: { lat: 14.395899531984513, lng: 120.85863703023404 }
		},
		{
			name: 'Reception',
			time: '6:00 PM',
			venue: "Cedes Events' Place & Catering Services",
			address: '231 Sto. Domingo St, Tanza, 4108 Cavite',
			description: '',
			map: { lat: 14.395656409564257, lng: 120.85892077944396 }
		}
	],

	zoom: {
		title: 'Join via Zoom',
		description: 'We would love to have you with us online.',
		note: 'Zoom meeting details will be provided later.'
	},
dressCode: {
		title: 'Formal Attire',
		description: 'Formal dress in any of the shades below.',

		/** The colours guests are invited to wear, in the order they are shown. */
		palette: [
			{ name: 'Dusty Blue', hex: '#8c9fb1' },
			{ name: 'Ivory', hex: '#f2ebe1' },
			{ name: 'Champagne', hex: '#e3cfb1' },
			{ name: 'Slate Blue', hex: '#5d7890' }
		]
	},

	rsvp: {
		/**
		 * Shown to guests, and checked against `wedding.start` in
		 * `wedding.test.ts` because this value has been *after* the ceremony
		 * before.
		 *
		 * MUST match the `isBeforeCutoff()` timestamp in the deployed ruleset,
		 * which lives in the Firebase console and not in this repo — so there is
		 * no file here to diff against, and nothing keeps the two in step except
		 * whoever changes them. Confirm the real cutoff with the couple.
		 */
		deadline: '15 January 2027',

		/**
		 * The invitation message, one line per paragraph break.
		 *
		 * Moved out of `rsvp/message.ts` so the couple can reword the whole thing
		 * without touching code, which is what every other piece of copy in this
		 * file is for. `{...}` tokens are substituted with the household's own
		 * details — `{household}`, `{names}`, `{deadline}`, `{link}`, `{code}` and
		 * `{seats}` — and `{seats}` carries its noun, so "2 seats" and "1 seat" both
		 * read correctly without the plural living in the copy.
		 *
		 * `deadline` above is a separate value because it is also the cutoff the
		 * deployed ruleset enforces by hand; this is only what a guest is told.
		 *
		 * A household with its own message ignores all of this — see
		 * `InvitationInput.custom`.
		 */
		invitation: {
			greeting: 'Hi {household}!',
			invitation: '{names} are getting married and would be honoured by your presence.',
			deadline: 'Kindly reply by {deadline}.',
			access: 'Your invitation: {link}',
			code: 'Your code: {code} — {seats} reserved for you.'
		},

		/** Zoom-only variant of the invitation message. */
		zoomInvitation: {
			greeting: 'Hi {household}!',
			invitation:
				'{names} are getting married and would love for you to join us via Zoom.',
			deadline: 'Kindly reply by {deadline}.',
			access: 'Your invitation: {link}',
			code: 'Your code: {code}',
			zoomNote: 'Zoom meeting details will be provided later.'
		},

		/**
		 * Where a guest goes when their code does not work — which will happen,
		 * because codes are read off cards and typed on phones. Empty rather than
		 * a placeholder mailbox, so the flow renders the name as plain text instead
		 * of a `mailto:` that bounces.
		 */
		contact: 'RSVP helper',
		contactEmail: 'mikasjames@gmail.com',

		/** Dead — RSVPs go to Firestore through src/lib/rsvp/ now. */
		endpoint: 'https://formspree.io/f/YOUR-FORM-ID'
	},

	/**
	 * The GCash QR is an image rather than a link, so a guest can send a gift
	 * without typing an account number. `static/images/gcash-qr.png` is rebuilt
	 * from the screenshot in `artwork/`; see `artwork/README.md` to replace it.
	 *
	 * `details` mirrors the masked strings GCash prints under the QR, so a guest
	 * can check the recipient against what the app shows after scanning. This is
	 * display copy, not read from the payload: keep it in sync with
	 * `artwork/gcash-qr-source.jpg` by hand.
	 */
	gcash: {
		qr: '/images/gcash-qr.png',
		label: 'GCash · InstaPay',
		details: [
			{ label: 'Account name', value: 'MI***L J** A.' },
			{ label: 'Mobile No.', value: '0912 661 ••••' }
		],
		hint: 'Scan with the GCash app to send a gift.'
	}
} as const;

/**
 * /mind: one night in my head, from 3:07 to morning, in no useful order.
 *
 * Everything the page says lives here, so a thought can be added, cut or
 * reworded without touching how the page moves.
 *
 * A chapter:
 *   id, time, name   the anchor, the clock and the title on its plate
 *   night            painted in ink, with light text (otherwise it is paper)
 *   rain, dust       0 to 1: how much weather falls in it
 *   sway             degrees the whole page rocks while you are inside it
 *
 * A thought:
 *   say     the words: a string, or a list of pieces where a piece may be
 *           { t, post } (a link to one of my posts) or { t, mark } (marker pen)
 *   lines   instead of say: a short block, one line each
 *   voice   'main' (default), 'hand' (the one that wants), 'loud' (the one
 *           that pushes), 'mono' (the one that keeps the minutes)
 *   size    'xl' | 'l' | 'm' (default) | 's'
 *   at      0 to 1: where it sits across the page. Left out, it sits in the
 *           same column as every other page of the site
 *   w       its width, in rem
 *   turn    degrees it is tipped
 *   gap     how far below the last thought it starts, in hundredths of the
 *           window's height (negative to overlap)
 *   depth   px it drifts against the scroll, so it floats nearer or further
 *   fx      'type' (lines arrive one by one), 'echo' (it repeats itself),
 *           'scatter' (the words wander off), 'struck' (it fades once crossed out)
 *   thread  what the orange line does when it gets here: 'under', 'strike',
 *           'loop', 'knot', 'left', 'right', 'end'
 *   flash   lightning, when this one arrives
 *
 * A drawing: instead of words, `draw` names a picture the orange line makes
 * in one stroke as it passes ('clock', 'door', 'notes', 'butterfly', 'face',
 * 'bed', 'moon', 'bread', 'spiral', 'skyline'; they are in $lib/mind/figures.js).
 * It takes `at`, `w` and `gap` like a thought, and gets a row of its own.
 */

export const cover = {
	// Nobody sees this: the page opens on a drawing instead ('mind', in $lib/mind/figures.js). It
	// is there for anyone who is read the page.
	title: 'mind',
	// The clock on the cover runs, but only the seconds: it is always this time in here.
	time: '3:07',
	lead: 'The other pages are the tidy version. This is the room behind them.',
	rain: 0.55
};

export const chapters = [
	{
		id: 'the-meeting',
		time: '3:07 am',
		name: 'the meeting',
		night: true,
		rain: 0.6,
		sway: 1.1,
		thoughts: [
			{ say: 'it is 3:07 am and my brain has called a meeting.', size: 'xl', gap: 10 },
			{ draw: 'clock', at: 0.14, w: 9.5, gap: 7 },
			{
				voice: 'mono',
				fx: 'type',
				lines: [
					'agenda',
					'1. that thing i said in 2019',
					'2. is the door locked',
					'3. what is the point of anything',
					'4. new app idea (urgent)'
				],
				at: 0.66,
				w: 22,
				gap: 5
			},
			{ voice: 'hand', say: 'the door is locked.', at: 0.14, w: 14, turn: -3, gap: 12 },
			{ draw: 'door', at: 0.52, w: 7, gap: 3 },
			{ voice: 'hand', say: 'is it though', at: 0.3, w: 12, turn: 2, fx: 'echo', gap: 7 },
			{
				say: 'why does my brain keep every embarrassing moment in 4k and the good days in 144p?',
				size: 'l',
				at: 0.74,
				w: 31,
				gap: 24,
				thread: 'left'
			},
			{
				say: [
					'everyone i have ever embarrassed myself in front of is asleep right now. none of them remember it. ',
					{ t: 'i am the only one keeping it alive.', mark: true }
				],
				gap: 24
			},
			{ voice: 'mono', fx: 'type', lines: ['> close eyes', '> ok'], at: 0.2, w: 12, gap: 22 },
			{ say: 'sleep.', size: 'xl', at: 0.46, w: 13, gap: 12, fx: 'struck', thread: 'strike' },
			{
				voice: 'hand',
				say: 'what if i redesign my website again',
				at: 0.76,
				w: 17,
				turn: -4,
				gap: 9
			},
			{ voice: 'mono', say: 'tick.', size: 's', at: 0.92, w: 4, gap: 16 },
			{ voice: 'mono', say: 'tick.', size: 's', at: 0.07, w: 4, gap: 9 }
		]
	},
	{
		id: 'tabs',
		time: '3:31 am',
		name: 'tabs',
		thoughts: [
			{ say: 'i have 47 tabs open. in the browser too.', size: 'xl', gap: 10, thread: 'under' },
			{
				voice: 'hand',
				say: "one of them is playing music. i can't find which one.",
				at: 0.72,
				w: 18,
				turn: 3,
				gap: 12
			},
			{ draw: 'notes', at: 0.46, w: 8, gap: 3 },
			{
				say: "i read somewhere that a caterpillar doesn't grow wings. it dissolves. inside the cocoon it is basically soup.",
				at: 0.06,
				w: 29,
				gap: 22,
				thread: 'right'
			},
			{
				say: 'and whatever climbs out still remembers things the caterpillar learned.',
				at: 0.7,
				w: 27,
				gap: 14,
				thread: 'left'
			},
			{
				voice: 'mono',
				say: '// fact check: mostly soup. bits of the brain stay. still.',
				size: 's',
				at: 0.78,
				w: 19,
				gap: 5
			},
			{ voice: 'hand', say: 'subhanallah.', at: 0.34, w: 11, turn: -2, gap: 9 },
			{ draw: 'butterfly', at: 0.68, w: 11.5, gap: 4 },
			{
				say: 'so where was the memory, while it was soup?',
				size: 'l',
				at: 0.16,
				w: 26,
				gap: 22,
				thread: 'loop'
			},
			{ say: 'where am i, when i am asleep?', size: 'xl', at: 0.6, w: 30, gap: 26 },
			{ say: 'wait. what was i', size: 'l', at: 0.26, w: 20, gap: 24, fx: 'scatter' },
			{ voice: 'hand', say: 'tabs. right.', at: 0.62, w: 10, turn: -2, gap: 14 },
			{
				say: [
					'i once wrote that ',
					{ t: 'context is a cache, not a database', post: 'context-is-a-cache-not-a-database' },
					'. i think memory is too. every time i remember something, i am only reading the copy i made the last time i remembered it.'
				],
				gap: 20
			},
			{
				voice: 'mono',
				fx: 'type',
				lines: ['cache hit: childhood', 'age: unknown', 'status: stale, served anyway'],
				at: 0.12,
				w: 19,
				gap: 9
			}
		]
	},
	{
		id: 'the-three-of-us',
		time: '3:58 am',
		name: 'the three of us',
		night: true,
		rain: 1,
		sway: 3.2,
		thoughts: [
			{
				say: [
					'the old scholars said ',
					{ t: 'the soul has three powers', post: 'from-dust-to-discernment' },
					'.'
				],
				size: 'l',
				gap: 10
			},
			{ voice: 'hand', say: 'one craves.', at: 0.1, w: 10, turn: -2, gap: 10 },
			{ voice: 'loud', say: 'one strikes.', at: 0.46, w: 16, gap: 2 },
			{ voice: 'mono', say: 'one judges.', at: 0.88, w: 9, gap: 2 },
			{
				say: 'nobody warned me all three talk at the same time.',
				at: 0.55,
				w: 26,
				gap: 16
			},
			{ voice: 'hand', say: 'five more minutes.', at: 0.08, w: 13, turn: -3, gap: 22 },
			{ voice: 'loud', say: 'we are behind.', size: 'l', at: 0.52, w: 24, gap: 3 },
			{ voice: 'mono', say: 'behind whom?', at: 0.82, w: 10, gap: 4 },
			{
				voice: 'hand',
				say: "let's just check the phone. one video.",
				at: 0.16,
				w: 16,
				turn: 2,
				gap: 13
			},
			{
				voice: 'loud',
				say: 'everyone your age has shipped more.',
				size: 'l',
				at: 0.38,
				w: 30,
				turn: -1,
				gap: 6
			},
			{ voice: 'mono', say: 'citation needed.', at: 0.74, w: 12, gap: 4 },
			{ voice: 'hand', say: 'will i ever make it?', at: 0.1, w: 15, turn: -2, gap: 14 },
			{
				voice: 'loud',
				say: 'you were never in the options.',
				size: 'l',
				at: 0.82,
				w: 28,
				turn: 1,
				gap: 9
			},
			{
				voice: 'hand',
				say: 'what if we start a new project instead. new ones are fun.',
				at: 0.66,
				w: 19,
				turn: 3,
				gap: 16,
				thread: 'knot'
			},
			{
				voice: 'mono',
				say: [
					'you dropped the last four at week three. ',
					{ t: 'we wrote about this', post: 'i-was-wrong-about-myself' },
					'.'
				],
				at: 0.1,
				w: 21,
				gap: 12
			},
			{
				voice: 'loud',
				say: 'this one is different.',
				size: 'l',
				at: 0.46,
				w: 26,
				turn: 1,
				gap: 8
			},
			{ voice: 'mono', say: 'you said that too.', at: 0.8, w: 12, gap: 4 },
			{
				voice: 'loud',
				say: 'get up. build. now.',
				size: 'xl',
				at: 0.2,
				w: 46,
				turn: -2,
				gap: 18,
				flash: true
			},
			{ say: 'which one of them is me?', size: 'xl', gap: 38, thread: 'under' },
			{ draw: 'face', at: 0.5, w: 9, gap: 4 },
			{ voice: 'hand', say: 'the one asking.', at: 0.62, w: 12, turn: -2, gap: 5 },
			{ voice: 'hand', say: 'or the one listening.', at: 0.3, w: 15, turn: 2, fx: 'echo', gap: 9 }
		]
	},
	{
		id: 'loose-change',
		time: '4:20 am',
		name: 'loose change',
		sway: 0.5,
		thoughts: [
			{ say: 'the word bed looks like a bed.', at: 0.06, w: 22, gap: 12, depth: 50 },
			{ draw: 'bed', at: 0.6, w: 13, gap: 3 },
			{
				voice: 'hand',
				say: 'who heard the first echo, and who did they think it was?',
				at: 0.76,
				w: 18,
				turn: 3,
				gap: 6,
				depth: -40
			},
			{
				say: 'nobody knows what their own voice sounds like.',
				size: 'l',
				at: 0.34,
				w: 27,
				gap: 16,
				thread: 'right'
			},
			{
				voice: 'mono',
				say: 'every temporary fix i have shipped is still in production.',
				at: 0.04,
				w: 17,
				gap: 12,
				depth: 70
			},
			{
				say: [{ t: 'light mode is king.', post: 'lightmode-is-king' }],
				at: 0.7,
				w: 18,
				gap: 4,
				depth: -30
			},
			{ voice: 'hand', say: '(i said what i said)', at: 0.8, w: 13, turn: -3, gap: 2 },
			{
				say: 'the moon has watched every person who ever lived, and it still shows up.',
				size: 'xl',
				at: 0.14,
				w: 42,
				gap: 18,
				thread: 'under'
			},
			{ draw: 'moon', at: 0.74, w: 10, gap: 2 },
			{
				voice: 'hand',
				say: "you can't hum while holding your nose.",
				at: 0.6,
				w: 17,
				turn: 2,
				gap: 16,
				depth: 40
			},
			{ voice: 'mono', say: '(you just tried.)', size: 's', at: 0.72, w: 11, gap: 3 },
			{
				say: "i have never once said 'i will remember that' and then remembered that.",
				at: 0.1,
				w: 26,
				gap: 12,
				depth: -50
			},
			{
				voice: 'mono',
				fx: 'type',
				lines: ['// it works', '// do not ask why', '// do not touch'],
				at: 0.78,
				w: 13,
				gap: 8,
				depth: 60
			},
			{
				say: 'somewhere, someone is the best in the world at a thing they have never tried.',
				size: 'l',
				at: 0.38,
				w: 31,
				gap: 16,
				thread: 'loop'
			},
			{ voice: 'hand', say: 'i like bread.', at: 0.06, w: 12, turn: -4, gap: 16, depth: 30 },
			{ voice: 'mono', say: '(not a thought. a position.)', size: 's', at: 0.08, w: 16, gap: 2 },
			{ draw: 'bread', at: 0.3, w: 9, gap: 4 },
			{
				say: "there is a photo of me in a stranger's holiday album. i am in the background, mid-blink, forever.",
				at: 0.66,
				w: 26,
				gap: 6,
				depth: -40
			},
			{
				voice: 'hand',
				say: 'why do i turn the music down to look for an address?',
				at: 0.24,
				w: 18,
				turn: 2,
				gap: 14,
				depth: 50
			},
			{
				say: 'a day is long. a decade is nothing. nobody can explain this to me.',
				size: 'l',
				at: 0.56,
				w: 29,
				gap: 14
			}
		]
	},
	{
		id: 'the-deep-end',
		time: '4:44 am',
		name: 'the deep end',
		night: true,
		dust: 1,
		thoughts: [
			{
				say: 'one day somebody will say my name for the last time, and it will be an ordinary day.',
				size: 'xl',
				gap: 16
			},
			{ voice: 'hand', say: 'forgive me oh my lord.', at: 0.62, w: 17, turn: -2, gap: 12 },
			{
				say: 'i did not choose where i was born, or when, or to whom.',
				size: 'l',
				gap: 46
			},
			{
				say: 'most of what i call my work is standing on things i never earned.',
				gap: 8
			},
			{
				voice: 'hand',
				say: [{ t: 'stay unassuming.', post: 'stay-unassuming' }],
				at: 0.64,
				w: 13,
				turn: -2,
				gap: 6
			},
			{
				say: 'the dust i am made of is older than every single thing i am worried about.',
				size: 'l',
				gap: 46,
				thread: 'left'
			},
			{ draw: 'spiral', at: 0.82, w: 10.5, gap: 7 },
			{
				say: 'everything i have built will stop working one day.',
				size: 'l',
				gap: 30
			},
			{
				voice: 'mono',
				fx: 'type',
				lines: ['servers: off', 'domain: lapsed', 'last visitor: a crawler'],
				at: 0.6,
				w: 15,
				gap: 6
			},
			{ say: "i think i'm okay with that.", size: 'xl', gap: 40, thread: 'under' },
			{
				say: [
					'i did not make any of it to be remembered. i made it because ',
					{ t: 'making things', post: 'make-so-you-can-be-happy' },
					' is the only time the meeting goes quiet.'
				],
				gap: 40
			},
			{ voice: 'hand', say: '...', at: 0.5, w: 3, gap: 30 },
			{ say: 'anyway.', size: 'l', gap: 24 }
		]
	},
	{
		id: 'morning',
		time: '5:26 am',
		name: 'morning',
		thoughts: [
			{
				say: 'somewhere a call to prayer starts. thin, far off, right on time.',
				gap: 10,
				thread: 'left'
			},
			{ draw: 'skyline', at: 0.5, w: 26, gap: 5 },
			{ say: 'meeting adjourned. nothing was decided.', size: 'l', gap: 18 },
			{
				voice: 'hand',
				say: '(the door was locked, by the way.)',
				at: 0.68,
				w: 17,
				turn: -2,
				gap: 9
			},
			{ say: "it's quiet now. not empty. quiet.", gap: 26 },
			{ say: "i think i'll make something today.", size: 'xl', gap: 30, thread: 'end' },
			{
				voice: 'hand',
				say: 'small. just to see if it works.',
				at: 0.56,
				w: 16,
				turn: 2,
				gap: 9
			}
		]
	}
];

// The page's last words.
export const ending = 'same time tomorrow.';

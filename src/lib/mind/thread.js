/**
 * The orange line that runs down /mind: one train of thought, drawn with a
 * single stroke from the title to the last line of the page. Where a thought
 * asks for it, the line underlines it, crosses it out, circles it or ties
 * itself in a knot beside it; where the page leaves it a box, it draws a
 * picture there (see figures.js); in between it wanders, and goes round
 * whatever is written in its way if there is room to.
 *
 * Nothing here touches the page. It takes boxes (in the page's own pixels) and
 * returns points, so it can be run and plotted on its own.
 */

import { FIGURES } from './figures.js';
import { clamp, lerp, mulberry32, noise1, smoothstep } from './noise.js';

const SPACING = 3; // px between the points handed back
const CLEAR = 20; // px the line keeps from words it is walking past
const EASE = 130; // px over which it eases out to go round them, and back afterwards

/**
 * @param {{ kind: string, x: number, y: number, w: number, h: number, em?: number,
 *           figure?: string, opens?: boolean,
 *           last?: { x: number, y: number, w: number, h: number } }[]} anchors
 *        Boxes round the words of each thought the line reacts to, in reading
 *        order; `last` is the box of the final line of the words. For kind 'draw' the box is
 *        the room left for a picture, and `figure` names it.
 * @param {{ width: number, seed?: number, weight?: number,
 *           avoid?: { x: number, y: number, w: number, h: number }[] }} options
 *        `avoid` is whatever else is written on the page, as boxes. On its way from one thought
 *        to the next the line passes beside those, and beside the thoughts it is not visiting,
 *        rather than through them, wherever a side is free.
 *        An anchor of kind 'draw' may say it `opens` the page (see `opening` below).
 * @returns {{ n: number, x: Float32Array, y: Float32Array, w: Float32Array, gate: Float32Array,
 *             opening: { from: number, to: number } | null }}
 *          `gate` is how far down the page the pen must have got for a point to be drawn; it never
 *          decreases along the line. `opening` is the stretch of gates that belongs to the picture
 *          the page opens on, if it has one.
 */
export function buildThread(anchors, { width, seed = 7, weight = 2.2, avoid = [] }) {
	const rand = mulberry32(seed);
	const wander = noise1(seed + 1);
	/** @type {{ x: number, y: number, g: number }[]} */
	const way = [];

	const margin = Math.min(28, width * 0.05);
	const keepIn = (x) => clamp(x, margin, width - margin);

	// Everything written down: the thoughts the line visits, and the ones it only passes.
	const texts = [...anchors.filter((anchor) => anchor.kind !== 'draw'), ...avoid];
	let leaving; // the thought the line was at last
	let opening = null;

	// Where the line passes a box of words: just clear of the nearer side, if that side is on the
	// page. On a narrow screen most lines of type fill it, and the line has to go through.
	function beside(box, x) {
		const left = box.x - CLEAR - 10;
		const right = box.x + box.w + CLEAR + 10;
		const leftFree = left >= margin;
		const rightFree = right <= width - margin;
		if (leftFree && rightFree) return Math.abs(x - left) <= Math.abs(x - right) ? left : right;
		if (leftFree) return left;
		return rightFree ? right : null;
	}

	// Join a run of points to what is already down. A long way down, the line strolls there; and
	// if words are in its way it goes round them. `own` is the thought the run belongs to: the
	// line comes down the side of it that the run starts on, unless it is `open` to any approach.
	function add(points, own, open = false) {
		if (!points.length) return;
		const from = way.at(-1);
		const to = points[0];
		const drop = from ? to.y - from.y : 0;
		const strolls = drop > 300;
		const reach = Math.min(150, width * 0.15);
		const walk = (steps) =>
			Array.from({ length: steps }, (_, j) => {
				const t = (j + 1) / (steps + 1);
				const y = lerp(from.y, to.y, t);
				// Wide in the middle of the walk, back on course at both ends.
				const swing = strolls ? wander(y / 310) * reach * Math.sin(Math.PI * t) : 0;
				// Drawn as the pen comes level with it, and never later than what it leads to.
				return { x: keepIn(lerp(from.x, to.x, t) + swing), y, g: Math.min(y, to.g) };
			});

		if (drop > 110) {
			// In short steps first, to find out whether anything is in the way.
			const close = walk(Math.floor(drop / 55));
			const sides = new Map();
			let turned = false;
			for (const point of close) {
				for (const box of texts) {
					if (box === own && open) continue;
					const off = Math.max(box.y - CLEAR - point.y, point.y - (box.y + box.h + CLEAR), 0);
					// It eases out before the words and back after them. Not after the ones it has
					// just left, though: it set off from under those.
					if (off > (box === leaving ? 0 : EASE)) continue;
					if (point.x < box.x - CLEAR - 10 || point.x > box.x + box.w + CLEAR + 10) continue;
					if (!sides.has(box)) sides.set(box, beside(box, box === own ? to.x : point.x));
					const side = sides.get(box);
					if (side === null) continue;
					const x = lerp(side, point.x, smoothstep(0, EASE, off));
					turned ||= Math.abs(x - point.x) > 2;
					point.x = x;
				}
			}
			// With a clear run, a few long steps make the looser line.
			way.push(...(turned ? close : strolls ? walk(Math.floor(drop / 230)) : []));
		}
		way.push(...points);
		leaving = own;
	}

	const at = (x, y, g = y) => ({ x, y, g });

	for (const anchor of anchors) {
		const box = anchor;
		const line = anchor.last ?? anchor;
		const midY = box.y + box.h / 2;

		if (anchor.kind === 'under' || anchor.kind === 'end') {
			// The box round a line of type reaches down past its descenders; the stroke goes just
			// under the letters themselves, where a pen would put it.
			const y = line.y + line.h - (anchor.em ?? line.h) * 0.08;
			const run = [
				at(line.x - 14, y + 3),
				at(line.x + line.w * 0.34, y - 2),
				at(line.x + line.w * 0.68, y + 3),
				at(line.x + line.w + 18, y - 1)
			];
			// The last line of the page does not stop: it carries on out of the window, level.
			if (anchor.kind === 'end') {
				run.push(at(lerp(line.x + line.w, width, 0.5), y + 2), at(width + 90, y));
			}
			add(run, box);
		} else if (anchor.kind === 'strike') {
			// Three passes, there and back and there again: properly crossed out.
			const top = box.y + box.h * 0.4;
			const drop = box.h * 0.13;
			add(
				[
					at(box.x - 20, top + 3),
					at(box.x + box.w * 0.5, top - 2),
					at(box.x + box.w + 24, top + 2),
					at(box.x + box.w * 0.5, top + drop + 2),
					at(box.x - 12, top + drop * 2),
					at(box.x + box.w * 0.5, top + drop * 3 - 2),
					at(box.x + box.w + 30, top + drop * 3 + 3)
				],
				box
			);
		} else if (anchor.kind === 'loop') {
			const cx = box.x + box.w / 2;
			const rx = box.w / 2 + 30;
			const ry = box.h / 2 + 22;
			const from = way.at(-1) ?? at(cx - rx, midY - ry);
			// Start on the side the line arrives from, and go round a little more than once.
			const start = Math.atan2((from.y - midY) / ry, (from.x - cx) / rx);
			const run = [];
			const steps = 30;
			for (let i = 0; i <= steps; i++) {
				const t = i / steps;
				const angle = start + t * Math.PI * 2 * 1.16;
				const grow = 1 + t * 0.08;
				run.push(
					at(
						cx + Math.cos(angle) * rx * grow,
						midY + Math.sin(angle) * ry * grow,
						lerp(box.y - 20, box.y + box.h + 20, t)
					)
				);
			}
			// It starts its lap on the side the line is coming from, so nothing is in the way.
			add(run, box, true);
		} else if (anchor.kind === 'knot') {
			// Beside the words, on whichever side has the room.
			const radius = clamp(width * 0.11, 46, 120);
			const onLeft = box.x + box.w / 2 > width / 2;
			const cx = keepIn(onLeft ? box.x - radius - 28 : box.x + box.w + radius + 28);
			const run = [];
			let angle = rand() * Math.PI * 2;
			const turns = 130;
			for (let i = 0; i <= turns; i++) {
				const t = i / turns;
				angle += 0.6 + rand() * 0.8;
				const r = radius * (0.2 + 0.8 * rand());
				run.push(
					at(
						cx + Math.cos(angle) * r * 1.2,
						midY + Math.sin(angle) * r * 0.86,
						lerp(midY - radius, midY + radius, t)
					)
				);
			}
			add(run, box);
		} else if (anchor.kind === 'draw') {
			const figure = FIGURES[anchor.figure];
			if (!figure) continue;
			// As large as the box allows, in the middle of it.
			const scale = Math.min(box.w / 100, box.h / figure.height);
			const left = box.x + (box.w - 100 * scale) / 2;
			const top = box.y + (box.h - figure.height * scale) / 2;
			// Drawn whichever way round starts nearer to where the line already is.
			const from = way.at(-1);
			const [first] = figure.points;
			const flipped =
				figure.mirror &&
				from &&
				Math.abs(left + (100 - first[0]) * scale - from.x) <
					Math.abs(left + first[0] * scale - from.x);
			const place = (x, y, g) => at(left + (flipped ? 100 - x : x) * scale, top + y * scale, g);
			if (anchor.opens) {
				// The picture the page opens on is drawn against the clock, not the scroll (sky.js
				// sees to that): its gates run from the top of its box to the foot, in the order
				// and at the pace the pen goes. Whatever trails out of it is plain line again.
				const foot = box.y + box.h;
				opening = { from: box.y, to: foot };
				add(
					figure.points.map(([x, y, along]) =>
						along <= figure.done
							? place(x, y, lerp(box.y, foot, along / figure.done))
							: place(x, y, Math.max(foot, top + y * scale))
					)
				);
				continue;
			}
			// A picture takes its time: it is still being drawn well after its box has come into
			// the window, where the same length of plain line would have gone by in a blink.
			const starts = top + first[1] * scale;
			const ends = Math.max(top + Math.max(figure.height * scale * 2.2, 260), starts + 160);
			add(figure.points.map(([x, y, along]) => place(x, y, lerp(starts, ends, along))));
		} else if (anchor.kind === 'left') {
			add([at(keepIn(box.x - 34), midY)], box);
		} else if (anchor.kind === 'right') {
			add([at(keepIn(box.x + box.w + 34), midY)], box);
		}
	}

	return { ...stroke(way, seed, weight), opening };
}

/** Turn the waypoints into a smooth, evenly sampled stroke with a hand's wobble and weight. */
function stroke(way, seed, weight) {
	// A curve through points that sit on top of each other has no direction: drop the repeats.
	const points = way.filter(
		(point, i) => i === 0 || Math.hypot(point.x - way[i - 1].x, point.y - way[i - 1].y) > 1
	);
	if (points.length < 2) {
		return {
			n: 0,
			x: new Float32Array(),
			y: new Float32Array(),
			w: new Float32Array(),
			gate: new Float32Array()
		};
	}

	const xs = [];
	const ys = [];
	const gates = [];

	for (let i = 0; i < points.length - 1; i++) {
		const p0 = points[Math.max(0, i - 1)];
		const p1 = points[i];
		const p2 = points[i + 1];
		const p3 = points[Math.min(points.length - 1, i + 2)];
		const count = Math.max(1, Math.ceil(Math.hypot(p2.x - p1.x, p2.y - p1.y) / SPACING));
		for (let j = 0; j < count; j++) {
			const t = j / count;
			const [x, y] = centripetal(p0, p1, p2, p3, t);
			xs.push(x);
			ys.push(y);
			gates.push(lerp(p1.g, p2.g, t));
		}
	}
	const end = points.at(-1);
	xs.push(end.x);
	ys.push(end.y);
	gates.push(end.g);

	const n = xs.length;
	const x = new Float32Array(n);
	const y = new Float32Array(n);
	const w = new Float32Array(n);
	const gate = new Float32Array(n);
	const wobbleX = noise1(seed + 2);
	const wobbleY = noise1(seed + 3);
	const press = noise1(seed + 4);

	let reached = -Infinity;
	for (let i = 0; i < n; i++) {
		x[i] = xs[i] + wobbleX(i * 0.021) * 1.4;
		y[i] = ys[i] + wobbleY(i * 0.021) * 1.4;
		// The pen starts light, leans in and out as it goes, and lifts at the very end.
		const taper = Math.min(1, 0.35 + i / 40, 0.35 + (n - 1 - i) / 40);
		w[i] = weight * (0.74 + 0.5 * (press(i * 0.007) * 0.5 + 0.5)) * taper;
		if (gates[i] >= reached) reached = gates[i];
		else if (reached - gates[i] > 12 && i) {
			// The pen is running late (it has just finished a picture or a knot): rather than the
			// stretch after it appearing all at once, it is drawn at a run until the pen catches up.
			// It only ever makes time up, though. A scribble met while late is drawn at its own
			// pace, that much late, not at the pace of every inch of line in it.
			const run = Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]) * 0.5;
			reached += Math.min(run, Math.max(0, gates[i] - gates[i - 1]));
		}
		gate[i] = reached;
	}

	return { n, x, y, w, gate };
}

/** A point on the centripetal Catmull-Rom curve from p1 to p2: it never loops back or overshoots. */
function centripetal(p0, p1, p2, p3, t) {
	const knot = (a, b) => Math.max(Math.sqrt(Math.hypot(b.x - a.x, b.y - a.y)), 1e-3);
	const t0 = 0;
	const t1 = t0 + knot(p0, p1);
	const t2 = t1 + knot(p1, p2);
	const t3 = t2 + knot(p2, p3);
	const u = lerp(t1, t2, t);

	const mix = (a, b, ta, tb) => {
		const span = tb - ta;
		const ka = (tb - u) / span;
		const kb = (u - ta) / span;
		return [a[0] * ka + b[0] * kb, a[1] * ka + b[1] * kb];
	};

	const a1 = mix([p0.x, p0.y], [p1.x, p1.y], t0, t1);
	const a2 = mix([p1.x, p1.y], [p2.x, p2.y], t1, t2);
	const a3 = mix([p2.x, p2.y], [p3.x, p3.y], t2, t3);
	const b1 = mix(a1, a2, t0, t2);
	const b2 = mix(a2, a3, t1, t3);
	return mix(b1, b2, t1, t2);
}

/**
 * The pictures the orange line draws on its way down /mind. Each is one
 * stroke: the line comes in, makes the picture without lifting, and carries
 * on, so every figure says where the line arrives and where it leaves.
 *
 * A figure is laid out in a box 100 wide and `height` tall (it may reach a
 * little outside, coming and going). Most can be drawn either way round, and
 * are, so the line comes in from whichever side it is already on; a clock or
 * a pair of notes cannot. Nothing here touches the page.
 *
 * The first of them is not passed on the way: it is what the page opens on.
 */

import { lerp, noise1, smoothstep } from './noise.js';

const RAD = Math.PI / 180;
/** How far the head on the cover is bowed, in degrees. */
const BOW = 36;

/** A pen that only ever adds to one line. Angles are degrees, clockwise from three o'clock. */
function pen() {
	/** @type {[number, number, number][]} x, y, and how fast the pen was going */
	const points = [];
	let x = 0;
	let y = 0;
	let speed = 1;
	let map = (px, py) => [px, py];
	let left = Infinity;

	const put = (nx, ny) => {
		points.push([nx, ny, speed]);
		x = nx;
		y = ny;
	};

	// Straight to a point. Laid down in short steps, so it stays straight once smoothed.
	const line = (nx, ny) => {
		if (!points.length) return put(nx, ny);
		const steps = Math.max(1, Math.ceil(Math.hypot(nx - x, ny - y) / 3));
		const fx = x;
		const fy = y;
		for (let i = 1; i <= steps; i++) {
			put(fx + ((nx - fx) * i) / steps, fy + ((ny - fy) * i) / steps);
		}
	};

	const api = {
		points,
		/** How many points in the picture ends and the line is merely leaving. */
		get left() {
			return Math.min(left, points.length - 1);
		},
		to(nx, ny) {
			line(...map(nx, ny));
			return api;
		},
		/** A curve to a point, pulled towards two others on the way. */
		curve(ax, ay, bx, by, nx, ny) {
			const fx = x;
			const fy = y;
			[ax, ay] = map(ax, ay);
			[bx, by] = map(bx, by);
			[nx, ny] = map(nx, ny);
			const steps = 16;
			for (let i = 1; i <= steps; i++) {
				const t = i / steps;
				const u = 1 - t;
				put(
					u * u * u * fx + 3 * u * u * t * ax + 3 * u * t * t * bx + t * t * t * nx,
					u * u * u * fy + 3 * u * u * t * ay + 3 * u * t * t * by + t * t * t * ny
				);
			}
			return api;
		},
		/** Round a centre, from one angle to another; the radii may change on the way (a spiral). */
		arc(cx, cy, rx, ry, from, to, endRx = rx, endRy = ry) {
			const steps = Math.max(4, Math.ceil(Math.abs(to - from) / 9));
			for (let i = 0; i <= steps; i++) {
				const t = i / steps;
				const angle = (from + (to - from) * t) * RAD;
				line(
					...map(
						cx + Math.cos(angle) * (rx + (endRx - rx) * t),
						cy + Math.sin(angle) * (ry + (endRy - ry) * t)
					)
				);
			}
			return api;
		},
		/** From here on, every point given is put through this first: a turn, a squeeze, a shift. */
		through(next) {
			map = next;
			return api;
		},
		/** From here on the pen goes this many times its usual speed. Only a picture drawn against
		 *  the clock shows it (see `opens` in thread.js). */
		pace(next) {
			speed = next;
			return api;
		},
		/** The picture is finished; whatever follows is the line going on its way. */
		leave() {
			left = points.length - 1;
			return api;
		}
	};
	return api;
}

/**
 * Each point also carries how far through the drawing it is, 0 to 1, by the clock rather than
 * by the inch: the pen may hurry over one part and linger on another. `done` is that figure
 * for the point where the picture itself is finished (1, unless the line has a way to go after).
 *
 * With `fit`, the picture is drawn in whatever space suited it and then set in the box: 100
 * wide, as tall as it turns out, and `height` is ignored.
 */
function figure(height, draw, { mirror = true, fit = false } = {}) {
	const line = pen();
	draw(line);
	const { points } = line;

	if (fit) {
		const picture = points.slice(0, line.left + 1);
		const xs = picture.map((point) => point[0]);
		const ys = picture.map((point) => point[1]);
		const left = Math.min(...xs);
		const top = Math.min(...ys);
		const scale = 100 / (Math.max(...xs) - left);
		for (const point of points) {
			point[0] = (point[0] - left) * scale;
			point[1] = (point[1] - top) * scale;
		}
		height = (Math.max(...ys) - top) * scale;
	}

	let length = 0;
	let time = 0;
	const when = points.map(([x, y, speed], i) => {
		if (i) {
			const step = Math.hypot(x - points[i - 1][0], y - points[i - 1][1]);
			length += step;
			time += step / speed;
		}
		return time;
	});
	return {
		height,
		mirror,
		length,
		done: time ? when[line.left] / time : 1,
		points: points.map(([x, y], i) => [x, y, time ? when[i] / time : 0])
	};
}

/** A turn about a point, clockwise, as something to put a pen's points through. */
const turn = (degrees, cx, cy) => {
	const cos = Math.cos(degrees * RAD);
	const sin = Math.sin(degrees * RAD);
	return (x, y) => [cx + (x - cx) * cos - (y - cy) * sin, cy + (x - cx) * sin + (y - cy) * cos];
};

export const FIGURES = {
	// What the page opens on, where its title would be: a mind. The line begins as a tangle, where
	// the skull would be; thinks its way out of that into a face, bowed under it, the eye shut;
	// and leaves the eye as a tear, which does not stop. Everything else on the page hangs from it.
	mind: figure(
		0,
		(p) => {
			// Drawn upright, then bowed.
			const bow = turn(BOW, 45, 75);
			p.through(bow);

			// The tangle: round and round, each lap somewhere else, another size, leaning another
			// way, and kept inside the skull it stands in for; until the last half-turn finds the
			// forehead. Scribbled, so the pen is quick.
			const sway = noise1(63);
			const lean = noise1(64);
			const reach = noise1(65);
			const tip = noise1(66);
			const whole = 12 * 360;
			p.pace(5);
			for (let a = 0; a <= whole; a += 9) {
				const calm = smoothstep(whole - 220, whole, a);
				const size = 0.3 + 0.62 * (reach(a / 115) * 0.5 + 0.5) ** 0.8;
				const slant = tip(a / 300) * 0.9;
				const lx = Math.cos(a * RAD) * 30 * size;
				const ly = Math.sin(a * RAD) * 20 * size;
				let x = sway(a / 150) * 16 + lx * Math.cos(slant) - ly * Math.sin(slant);
				let y = lean(a / 150) * 10 + lx * Math.sin(slant) + ly * Math.cos(slant);
				// Near the edge of the skull it is turned back, softly.
				const out = Math.hypot(x / 30, y / 20);
				if (out > 0.7) {
					const kept = (0.7 + 0.3 * Math.tanh((out - 0.7) / 0.3)) / out;
					x *= kept;
					y *= kept;
				}
				p.to(
					32 + lerp(x, Math.cos(a * RAD) * 30 * 0.82, calm),
					33 + lerp(y, Math.sin(a * RAD) * 20 * 0.82, calm)
				);
			}

			// The face, in one calm pass: brow, nose, lips, chin, and back along the jaw.
			p.pace(1)
				.curve(57, 39, 61, 44, 61, 50)
				.curve(61, 53, 59, 54, 58.5, 56.5)
				.curve(58.5, 60, 66, 66, 70.5, 72)
				.curve(72.5, 74.5, 70, 78.5, 63.5, 78)
				.curve(62, 79.5, 63, 82, 65.5, 83.5)
				.curve(66.5, 85.5, 63.5, 86, 60, 86.5)
				.curve(62.5, 86.8, 65.5, 88.5, 64.5, 90.5)
				.curve(63.5, 92.5, 61, 92.5, 60.5, 95)
				.curve(60, 97.5, 63.5, 99, 62.5, 102.5)
				.curve(61.5, 105.5, 58.5, 107, 54, 106.5)
				.curve(47, 105.5, 39, 102, 33.5, 95.5)
				// Up past where the ear would be, and over the eye: a brow that has given up.
				.curve(30.5, 91, 30, 84, 31.5, 76)
				.curve(33, 68, 34, 60.5, 36.5, 57.5)
				.curve(41, 54.5, 47, 51.5, 52.5, 52.5)
				// Down into the corner of the eye, along the lid and back under the lashes. Shut.
				.pace(0.8)
				.curve(55.5, 53.2, 54, 58.5, 51, 60.5)
				.curve(47, 62.3, 42.5, 63, 38.5, 62.5)
				.curve(41.5, 67, 48, 66.5, 51, 60.5);

			// And out of that corner, straight down, whichever way the head is bowed: past the
			// nose, off it, and one drop let go of in front of the mouth.
			const [ex, ey] = bow(51, 60.5);
			const x = ex + 2;
			const drop = 98;
			p.through((px, py) => [px, py])
				.pace(0.7)
				.curve(ex + 1.2, ey - 2.4, ex + 2.6, ey - 0.6, x, ey + 3.5)
				.to(x, drop)
				.curve(x + 0.4, drop + 3, x + 2.7, drop + 4.2, x + 2.7, drop + 6.6)
				.curve(x + 2.7, drop + 8.3, x + 1.5, drop + 9.5, x, drop + 9.5)
				.curve(x - 1.5, drop + 9.5, x - 2.7, drop + 8.3, x - 2.7, drop + 6.6)
				.curve(x - 2.7, drop + 4.2, x - 0.4, drop + 3, x, drop)
				// Back down one side of the drop, to carry on from its foot.
				.curve(x - 0.4, drop + 3, x - 2.7, drop + 4.2, x - 2.7, drop + 6.6)
				.curve(x - 2.7, drop + 8.3, x - 1.5, drop + 9.5, x, drop + 9.5)
				.to(x, 114)
				.leave()
				.to(x, 150);
		},
		{ mirror: false, fit: true }
	),

	// Seven minutes past three. Once round the rim, in along the long hand, out and back along
	// the short one, out the way it came, and a little further round before it drops away.
	clock: figure(
		100,
		(p) => {
			p.to(74, -18)
				.arc(50, 52, 40, 40, -48, 312)
				.curve(70.1, 34.2, 61.1, 44.1, 50, 52)
				.curve(58, 49, 67, 50, 75, 55)
				.curve(67, 58.5, 58, 57, 50, 52)
				.curve(56.7, 40.1, 65.7, 30.2, 76.8, 22.3)
				.arc(50, 52, 41.5, 41.5, -48, 44)
				.curve(77, 88, 79, 98, 84, 110);
		},
		{ mirror: false }
	),

	// A door on its floor, with a handle.
	door: figure(150, (p) => {
		p.to(-34, 4)
			.curve(-38, 60, -40, 122, -24, 142)
			.to(10, 146)
			.to(10, 8)
			.to(90, 8)
			.to(90, 76)
			.curve(84, 70, 72, 73, 72, 81)
			.curve(72, 90, 84, 91, 90, 86)
			.to(90, 146)
			.to(126, 142);
	}),

	// Two notes on one beam, their heads scribbled in.
	notes: figure(
		100,
		(p) => {
			p.to(2, 54)
				.arc(23, 82, 2, 1.5, 180, 1440, 19, 13.5)
				.to(42, 22)
				.to(90, 10)
				.to(90, 70)
				.arc(72, 70, 18, 13, 0, 1260, 2, 1.5)
				.curve(78, 84, 88, 94, 100, 102);
		},
		{ mirror: false }
	),

	// Down one antenna, back up the other, down the body, and a wing at a time.
	butterfly: figure(96, (p) => {
		p.to(72, -12)
			.to(65, 1)
			.curve(61, 9, 55, 16, 50, 22)
			.curve(46, 14, 40, 6, 34, 1)
			.curve(41, 10, 47, 18, 50, 26)
			.to(50, 74)
			.curve(64, 94, 90, 88, 82, 66)
			.curve(78, 56, 62, 52, 50, 50)
			.curve(72, 52, 104, 42, 98, 18)
			.curve(94, 0, 62, 12, 50, 30)
			.curve(38, 12, 6, 0, 2, 18)
			.curve(-4, 42, 28, 52, 50, 50)
			.curve(38, 52, 22, 56, 18, 66)
			.curve(10, 88, 36, 94, 50, 74)
			.to(50, 84)
			.curve(50, 94, 46, 102, 38, 110);
	}),

	// A face from the side, eyes shut: brow, eye, nose, lips, chin, and on down the neck.
	face: figure(150, (p) => {
		p.to(30, -16)
			.curve(34, -6, 38, -2, 44, 2)
			.curve(58, 6, 66, 22, 62, 38)
			.curve(52, 38, 40, 42, 32, 52)
			.curve(44, 58, 56, 54, 63, 47)
			.curve(66, 58, 80, 68, 86, 80)
			.curve(88, 88, 76, 90, 68, 87)
			.curve(66, 93, 77, 94, 76, 99)
			.curve(74, 103, 68, 102, 64, 104)
			.curve(69, 106, 76, 108, 73, 113)
			.curve(70, 117, 64, 115, 63, 119)
			.curve(63, 126, 72, 128, 68, 136)
			.curve(63, 144, 48, 142, 40, 134)
			.curve(34, 140, 34, 152, 38, 166);
	}),

	// Headboard, legs, footboard, then back along the top: a blanket, a pillow.
	bed: figure(64, (p) => {
		p.to(2, -12)
			.to(10, 6)
			.to(10, 62)
			.to(10, 46)
			.to(90, 46)
			.to(90, 62)
			.to(90, 22)
			.to(90, 34)
			.curve(76, 24, 58, 30, 46, 34)
			.curve(42, 20, 18, 20, 12, 33)
			.curve(4, 38, -6, 46, -10, 60)
			.to(-14, 74);
	}),

	// The moon, and one star hung beside it.
	moon: figure(104, (p) => {
		const star = (k) => [
			80 + 13 * Math.cos((-90 + 72 * k) * RAD),
			42 + 13 * Math.sin((-90 + 72 * k) * RAD)
		];
		p.to(70, -14)
			.to(61.9, 5.6)
			.arc(50, 50, 46, 46, -75, -285)
			.arc(86, 50, 50.5, 50.5, 118.5, 241.5)
			.curve(68, 10, 72, 24, star(4)[0], star(4)[1]);
		for (const k of [1, 3, 0, 2, 4]) p.to(...star(k));
		p.curve(66, 52, 76, 86, 72, 116);
	}),

	// A slice of bread, standing on the table.
	bread: figure(100, (p) => {
		p.to(-30, 8)
			.curve(-36, 40, -36, 72, -20, 83)
			.to(14, 86)
			.to(86, 86)
			.to(86, 46)
			.curve(86, 41, 97, 40, 97, 28)
			.curve(97, 12, 76, 7, 50, 7)
			.curve(24, 7, 3, 12, 3, 28)
			.curve(3, 40, 14, 41, 14, 46)
			.to(14, 86)
			.to(13, 102)
			.to(8, 116);
	}),

	// In along one arm, through the middle, out along the other.
	spiral: figure(100, (p) => {
		const turns = 1.6;
		const arm = [];
		for (let i = 0; i <= 80; i++) {
			const t = i / 80;
			const angle = (-90 + 360 * turns * t) * RAD;
			const r = 46 * (1 - t) ** 0.9;
			arm.push([50 + Math.cos(angle) * r, 50 + Math.sin(angle) * r]);
		}
		p.to(26, -10);
		for (const [x, y] of arm) p.to(x, y);
		for (const [x, y] of arm.toReversed()) p.to(100 - x, 100 - y);
		p.to(74, 110);
	}),

	// Rooftops, a dome and a minaret, along the edge of the morning.
	skyline: figure(46, (p) => {
		p.to(-26, 2)
			.curve(-29, 20, -27, 37, -12, 40)
			.to(6, 40)
			.to(6, 28)
			.to(17, 28)
			.to(17, 40)
			.to(26, 40)
			.to(26, 26)
			.curve(26, 16, 32, 11, 38, 10)
			.to(38, 4)
			.to(38, 10)
			.curve(44, 11, 50, 16, 50, 26)
			.to(50, 40)
			.to(59, 40)
			.to(59, 22)
			.to(57, 22)
			.to(57, 18)
			.to(59, 18)
			.to(59, 10)
			.to(61.5, 1)
			.to(64, 10)
			.to(64, 18)
			.to(66, 18)
			.to(66, 22)
			.to(64, 22)
			.to(64, 40)
			.to(73, 40)
			.to(73, 31)
			.to(79, 26)
			.to(85, 31)
			.to(85, 40)
			.to(116, 40);
	})
};

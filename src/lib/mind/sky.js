/**
 * Everything on /mind that is not words, painted on one canvas fixed behind
 * them: the ink the night chapters are flooded with (a brushed edge above,
 * drips below), the wash drifting inside it, rain, dust, a lightning strike,
 * and the orange thread.
 *
 * It knows nothing about the page's markup. The page hands it the floods of
 * ink and the chapters' weather as boxes and the thread as points, all in the
 * page's own pixels, then asks for a frame at a scroll position.
 */

import { clamp, lerp, mulberry32, noise1, smoothstep } from './noise.js';

/** How far past each side the ink is painted, so a tilted page shows no bare corner. */
const OVER = 160;
const STEP = 8;
/** The share of a sheet of wash, at each end, over which it fades into the next one along. */
const LAP = 0.14;
/** Seconds the pen takes over the picture the page opens on, after a breath before it starts. */
const HAND = 7.5;
const BREATH = 0.6;

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ still?: boolean }} [options] `still` draws the page finished and unmoving, for anyone
 *        who has asked their system for less motion.
 */
export function createSky(canvas, { still = false } = {}) {
	const ctx = canvas.getContext('2d');
	let W = 1;
	let H = 1;
	let dpr = 1;

	let colors = { night: '#131110', ink: '#f4ede5', accent: '#f9411f' };
	/** @type {any[]} */
	let zones = [];
	/** @type {any[]} */
	let weather = [];
	/** @type {ReturnType<typeof import('./thread.js').buildThread> | null} */
	let thread = null;
	let rain = [];
	let dust = [];

	// Three sheets of wash, further to nearer. Each is drawn once, small, and stretched soft.
	const sheets = [
		{ seed: 21, scale: 1.9, pace: 0.55, drift: 5, alpha: 0.085 },
		{ seed: 34, scale: 1.3, pace: 0.75, drift: -9, alpha: 0.07 },
		{ seed: 55, scale: 2.6, pace: 0.9, drift: 14, alpha: 0.06 }
	].map((sheet) => ({ ...sheet, mask: washMask(sheet.seed), tinted: null, tint: '' }));

	// How far down the page the pen has got. It chases the scroll, so the line is seen being drawn.
	let head = null;
	let waited = 0;
	let strikeAge = -1;
	let bolt = null;

	function resize() {
		W = Math.max(1, canvas.clientWidth);
		H = Math.max(1, canvas.clientHeight);
		// Sharp, but not so sharp that a large display pays for 15 million pixels a frame.
		dpr = Math.min(window.devicePixelRatio || 1, W * H > 1_600_000 ? 1.5 : 2);
		canvas.width = Math.round(W * dpr);
		canvas.height = Math.round(H * dpr);
		seedWeather();
	}

	function seedWeather() {
		const rand = mulberry32(11);
		const drops = clamp(Math.round((W * H) / 7200), 50, 230);
		rain = Array.from({ length: drops }, () => {
			const near = 0.22 + rand() * 0.78;
			return {
				x: rand() * (W + 320) - 160,
				y: rand() * (H + 160) - 80,
				length: 8 + near * near * 62,
				speed: 480 + near * 880,
				width: 0.7 + near * near * 2,
				alpha: 0.14 + near * 0.6
			};
		});
		const motes = clamp(Math.round((W * H) / 16000), 30, 100);
		dust = Array.from({ length: motes }, () => ({
			x: rand() * W,
			y: rand() * H,
			radius: 0.7 + rand() * rand() * 2.2,
			dx: 3 + rand() * 9,
			dy: -(2 + rand() * 7),
			phase: rand() * Math.PI * 2,
			alpha: 0.3 + rand() * 0.6
		}));
	}

	function setColors(next) {
		colors = { ...colors, ...next };
	}

	/**
	 * @param {{ zones: { top: number, bottom: number }[],
	 *           weather: { top: number, bottom: number, night: boolean, rain: number, dust: number }[],
	 *           thread: any }} scene
	 *        `zones` are the floods of ink; `weather` is every chapter top to bottom, with how much
	 *        falls in each.
	 */
	function setScene(scene) {
		thread = scene.thread;
		weather = scene.weather;
		zones = scene.zones.map((zone, index) => ({ ...zone, ...paintZone(zone, index) }));
	}

	// The shape of one flood of ink: a ragged brushed edge on top, a wet one below that runs.
	function paintZone(zone, index) {
		const rand = mulberry32(101 + index * 17);
		const rough = noise1(200 + index);
		const fine = noise1(300 + index);
		const edge = (x, wet) =>
			rough(x * 0.011 + (wet ? 40 : 0)) * 11 +
			fine(x * 0.06 + (wet ? 9 : 0)) * 4.5 +
			fine(x * 0.27) * 1.6;

		const path = new Path2D();
		path.moveTo(-OVER, zone.top + edge(-OVER, false));
		for (let x = -OVER + STEP; x <= W + OVER; x += STEP) {
			path.lineTo(x, zone.top + edge(x, false));
		}
		for (let x = W + OVER; x >= -OVER; x -= STEP) {
			path.lineTo(x, zone.bottom + edge(x, true));
		}
		path.closePath();

		// Ink that ran before it dried, each drip ending in a bead.
		const extras = new Path2D();
		const drips = Math.round(W / 105);
		for (let i = 0; i < drips; i++) {
			const x = rand() * W;
			const length = 14 + rand() * rand() * 150;
			const half = 1.4 + rand() * 3.2;
			const from = zone.bottom + edge(x, true) - 6;
			extras.rect(x - half, from, half * 2, length);
			extras.moveTo(x + half * 1.35, from + length);
			extras.arc(x, from + length, half * 1.35, 0, Math.PI * 2);
		}

		// And what the brush flicked off ahead of itself, above the top edge.
		const flecks = Math.round(W / 34);
		for (let i = 0; i < flecks; i++) {
			const x = rand() * W;
			const y = zone.top + edge(x, false) - 4 - rand() * rand() * 74;
			const r = 0.5 + rand() * rand() * 2.6;
			extras.moveTo(x + r, y);
			extras.arc(x, y, r, 0, Math.PI * 2);
		}

		return { path, extras };
	}

	/**
	 * 0 to 1: how much of a chapter's weather reaches this height of the page. Towards paper it
	 * thins to nothing before the edge; towards more night it eases into that chapter's amount.
	 */
	function weatherAt(y, kind) {
		const reach = 170;
		for (let i = 0; i < weather.length; i++) {
			const box = weather[i];
			if (y < box.top || y >= box.bottom) continue;
			const own = box[kind] || 0;
			const meet = (other, t) =>
				other?.night ? lerp(((other[kind] || 0) + own) / 2, own, t) : own * t;
			if (y - box.top < reach) {
				return meet(weather[i - 1], smoothstep(box.top, box.top + reach, y));
			}
			if (box.bottom - y < reach) {
				return meet(weather[i + 1], smoothstep(box.bottom, box.bottom - reach, y));
			}
			return own;
		}
		return 0;
	}

	const inView = (zone, scroll) => zone.bottom - scroll > -280 && zone.top - scroll < H + 280;

	function strike() {
		if (still) return;
		const rand = mulberry32(Math.floor(performance.now()));
		const points = [];
		let x = W * (0.56 + rand() * 0.26);
		let y = -30;
		while (y < H * 0.64) {
			points.push([x, y]);
			x += (rand() - 0.5) * 76 - 9;
			y += 16 + rand() * 36;
		}
		const fork = [];
		const start = Math.floor(points.length * 0.42);
		let [fx, fy] = points[start];
		for (let i = 0; i < 6; i++) {
			fork.push([fx, fy]);
			fx += 14 + rand() * 34;
			fy += 12 + rand() * 30;
		}
		bolt = { points, fork };
		strikeAge = 0;
	}

	/**
	 * Paint one frame.
	 *
	 * @param {{ scroll: number, tilt: number, time: number, dt: number }} frame
	 *        `scroll` is how far the top of the window is below the top of the page, `tilt` is in
	 *        radians.
	 * @returns {boolean} whether anything in view is still moving, so the page knows to keep
	 *          asking for frames while nobody is scrolling.
	 */
	function draw({ scroll, tilt, time, dt }) {
		let busy = false;
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, W, H);
		ctx.translate(W / 2, H / 2);
		ctx.rotate(tilt);
		ctx.translate(-W / 2, -H / 2);

		for (const zone of zones) {
			if (!inView(zone, scroll)) continue;
			ctx.save();
			ctx.translate(0, -scroll);
			ctx.fillStyle = colors.night;
			ctx.fill(zone.path);
			ctx.fill(zone.extras);
			ctx.clip(zone.path);
			ctx.translate(0, scroll);
			drawWash(zone, scroll, still ? 0 : time);
			ctx.restore();
		}
		if (!still && weather.some((box) => (box.rain || box.dust) && inView(box, scroll))) {
			busy = true;
		}

		drawRain(scroll, still ? 0 : dt);
		drawDust(scroll, still ? 0 : dt, time);
		if (thread?.n) busy = drawThread(scroll, dt) || busy;

		if (strikeAge >= 0) {
			strikeAge += dt;
			if (strikeAge > 0.75) strikeAge = -1;
			else {
				busy = true;
				drawStrike(scroll);
			}
		}

		return busy;
	}

	function drawWash(zone, scroll, time) {
		// Plain smoothing on purpose: asking for 'high' here costs more than half the frame rate,
		// and a wash stretched this far is a blur either way.
		ctx.imageSmoothingEnabled = true;
		ctx.imageSmoothingQuality = 'low';
		for (const sheet of sheets) {
			if (sheet.tint !== colors.ink) {
				sheet.tinted = tint(sheet.mask, colors.ink);
				sheet.tint = colors.ink;
			}
			const tw = Math.max(W, 720) * sheet.scale;
			const th = tw * 0.5;
			const gap = th * 0.58;
			const stride = tw * (1 - LAP);
			// Each sheet slides past more slowly than the words do: it is further away.
			const first = (zone.top - scroll) * sheet.pace - th * 0.35;
			const rows = Math.ceil((zone.bottom - zone.top + H) / gap) + 1;
			ctx.globalAlpha = sheet.alpha;
			for (let row = Math.max(0, Math.floor((-th - first) / gap)); row < rows; row++) {
				const y = first + row * gap;
				if (y > H + OVER) break;
				const slide = time * sheet.drift + row * tw * 0.37;
				// Neighbours overlap where each thins out (see washMask), so there is no join to see.
				const x0 = -OVER - tw - (((slide % stride) + stride) % stride);
				for (let x = x0; x < W + OVER; x += stride) ctx.drawImage(sheet.tinted, x, y, tw, th);
			}
		}
		ctx.globalAlpha = 1;
	}

	function drawRain(scroll, dt) {
		const slant = 0.34; // how far it is blown sideways for each unit it falls
		ctx.strokeStyle = colors.ink;
		ctx.lineCap = 'round';
		for (const drop of rain) {
			drop.y += drop.speed * dt;
			drop.x -= drop.speed * dt * slant;
			if (drop.y > H + 90) {
				drop.y -= H + 180;
				drop.x = Math.random() * (W + 320) - 60;
			}
			if (drop.x < -180) drop.x += W + 340;
			const amount = weatherAt(scroll + drop.y, 'rain');
			if (amount < 0.02) continue;
			ctx.globalAlpha = drop.alpha * Math.min(1, amount * 1.15);
			ctx.lineWidth = drop.width;
			ctx.beginPath();
			ctx.moveTo(drop.x, drop.y);
			ctx.lineTo(drop.x + drop.length * slant, drop.y - drop.length);
			ctx.stroke();
		}
		ctx.globalAlpha = 1;
	}

	function drawDust(scroll, dt, time) {
		ctx.fillStyle = colors.ink;
		for (const mote of dust) {
			mote.x += mote.dx * dt;
			mote.y += mote.dy * dt;
			if (mote.y < -10) mote.y += H + 20;
			if (mote.x > W + 10) mote.x -= W + 20;
			const amount = weatherAt(scroll + mote.y, 'dust');
			if (amount < 0.02) continue;
			const glint = 0.55 + 0.45 * Math.sin(time * 0.9 + mote.phase);
			ctx.globalAlpha = mote.alpha * amount * glint;
			ctx.beginPath();
			ctx.arc(mote.x, mote.y, mote.radius, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.globalAlpha = 1;
	}

	function drawThread(scroll, dt) {
		const { n, x, y, w, gate, opening } = thread;
		// The picture the page opens on stays down once it is drawn, wherever the window goes.
		const target = Math.max(scroll + H * 0.8, opening ? opening.to : -Infinity);
		let moving = false;
		if (still) head = Infinity;
		else if (head === null) {
			// Arriving at the top, the pen starts where that picture does.
			head = opening && scroll < opening.to ? opening.from : scroll;
			moving = true;
		} else if (opening && head < opening.to) {
			// And draws it at the pace of a hand, in its own time: all the reader waiting to scroll
			// can do is hurry it.
			waited += dt;
			if (waited > BREATH) {
				const hurry = 1 + (Math.max(0, scroll) / H) * 14;
				head = Math.min(opening.to, head + ((opening.to - opening.from) / HAND) * dt * hurry);
			}
			moving = true;
		} else {
			head += (target - head) * (1 - Math.exp(-dt * 7));
			if (Math.abs(target - head) < 0.6) head = target;
			else moving = true;
		}

		const top = scroll - 80;
		const bottom = scroll + H + 80;

		// Nothing drawn long before the pen passed the top of the window can still be in view. (Long
		// before, because a picture's first strokes may be at its foot.)
		let low = 0;
		let high = n - 1;
		while (low < high) {
			const mid = (low + high) >> 1;
			if (gate[mid] < top - 400) low = mid + 1;
			else high = mid;
		}

		ctx.save();
		ctx.translate(0, -scroll);
		ctx.strokeStyle = colors.accent;
		ctx.fillStyle = colors.accent;
		ctx.lineCap = 'round';
		ctx.lineJoin = 'round';

		let open = false;
		let weight = -1;
		let last = -1;
		for (let i = Math.max(1, low); i < n; i++) {
			if (gate[i] > head) break;
			last = i;
			const seen = (y[i] > top && y[i] < bottom) || (y[i - 1] > top && y[i - 1] < bottom);
			if (!seen) {
				if (open) ctx.stroke();
				open = false;
				continue;
			}
			// The width changes slowly, so long runs of the line share one and go down in one stroke.
			const step = Math.round(w[i] * 4);
			if (!open || step !== weight) {
				if (open) ctx.stroke();
				ctx.beginPath();
				ctx.lineWidth = step / 4;
				ctx.moveTo(x[i - 1], y[i - 1]);
				open = true;
				weight = step;
			}
			ctx.lineTo(x[i], y[i]);
		}
		if (open) ctx.stroke();

		// The nib, while the line is still being drawn.
		if (!still && last > 0 && last < n - 1 && y[last] > top && y[last] < bottom) {
			ctx.beginPath();
			ctx.arc(x[last], y[last], w[last] * 1.05, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.restore();
		return moving;
	}

	function drawStrike(scroll) {
		// Two pulses and a fade, as lightning does. Dim, and never more than this once.
		const t = strikeAge;
		const glow =
			t < 0.07 ? 1 : t < 0.14 ? 0.2 : t < 0.24 ? 0.85 : Math.max(0, 0.85 - (t - 0.24) * 1.9);
		if (glow <= 0 || !bolt) return;

		ctx.save();
		ctx.translate(0, -scroll);
		ctx.fillStyle = colors.ink;
		ctx.globalAlpha = glow * 0.13;
		for (const zone of zones) if (inView(zone, scroll)) ctx.fill(zone.path);
		ctx.restore();

		ctx.strokeStyle = colors.ink;
		ctx.lineJoin = 'miter';
		ctx.lineCap = 'butt';
		for (const [width, alpha] of [
			[9, 0.1],
			[2.4, 1]
		]) {
			ctx.lineWidth = width;
			ctx.globalAlpha = Math.min(1, glow * alpha * 1.2);
			for (const line of [bolt.points, bolt.fork]) {
				ctx.beginPath();
				line.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
				ctx.stroke();
			}
		}
		ctx.globalAlpha = 1;
	}

	return { resize, setColors, setScene, strike, draw };
}

/** A sheet of wash: soft blots, as opacity only, thinning to nothing at every edge. */
function washMask(seed) {
	const width = 512;
	const height = 256;
	const rand = mulberry32(seed);
	const layers = [
		[5, 3, 0.5],
		[10, 6, 0.26],
		[20, 12, 0.15],
		[40, 24, 0.09]
	].map(([cols, rows, weight]) => ({
		cols,
		rows,
		weight,
		values: Float32Array.from({ length: cols * (rows + 1) }, () => rand())
	}));

	const mask = new Uint8ClampedArray(width * height);
	for (let py = 0; py < height; py++) {
		// Thin out towards the top and bottom, so stacked sheets never show a seam.
		const fade = Math.sin((Math.PI * py) / (height - 1)) ** 0.8;
		for (let px = 0; px < width; px++) {
			let n = 0;
			for (const { cols, rows, weight, values } of layers) {
				const gx = (px / width) * cols;
				const gy = (py / height) * rows;
				const x0 = Math.floor(gx);
				const y0 = Math.floor(gy);
				const fx = gx - x0;
				const fy = gy - y0;
				const ux = fx * fx * (3 - 2 * fx);
				const uy = fy * fy * (3 - 2 * fy);
				const x1 = (x0 + 1) % cols;
				const a = values[y0 * cols + x0];
				const b = values[y0 * cols + x1];
				const c = values[(y0 + 1) * cols + x0];
				const d = values[(y0 + 1) * cols + x1];
				n += weight * (a + (b - a) * ux + (c - a + (a - b - c + d) * ux) * uy);
			}
			const u = px / (width - 1);
			const ends = smoothstep(0, LAP, u) * smoothstep(1, 1 - LAP, u);
			mask[py * width + px] = smoothstep(0.47, 0.72, n) * fade * ends * 255;
		}
	}
	return { width, height, mask };
}

/** The sheet as a picture, in one colour. */
function tint({ width, height, mask }, color) {
	const [r, g, b] = rgb(color);
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const context = canvas.getContext('2d');
	const image = context.createImageData(width, height);
	for (let i = 0; i < mask.length; i++) {
		image.data[i * 4] = r;
		image.data[i * 4 + 1] = g;
		image.data[i * 4 + 2] = b;
		image.data[i * 4 + 3] = mask[i];
	}
	context.putImageData(image, 0, 0);
	return canvas;
}

function rgb(color) {
	const hex = color.trim().replace('#', '');
	const full =
		hex.length === 3
			? hex
					.split('')
					.map((c) => c + c)
					.join('')
			: hex;
	const value = parseInt(full, 16);
	return Number.isNaN(value)
		? [244, 237, 229]
		: [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** Small, seeded randomness for /mind, so the page is drawn the same way on every visit. */

/** A repeatable stand-in for Math.random. */
export function mulberry32(seed) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** Smooth noise along a line: noise(x) wanders between -1 and 1. */
export function noise1(seed) {
	const rand = mulberry32(seed);
	const values = new Float32Array(256);
	for (let i = 0; i < 256; i++) values[i] = rand() * 2 - 1;
	return (x) => {
		const cell = Math.floor(x);
		const f = x - cell;
		const u = f * f * (3 - 2 * f);
		const a = values[cell & 255];
		const b = values[(cell + 1) & 255];
		return a + (b - a) * u;
	};
}

export const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));

export const lerp = (a, b, t) => a + (b - a) * t;

/** 0 at `from`, 1 at `to`, eased in between; `from` may be the larger of the two. */
export function smoothstep(from, to, value) {
	const t = clamp((value - from) / (to - from || 1e-6));
	return t * t * (3 - 2 * t);
}

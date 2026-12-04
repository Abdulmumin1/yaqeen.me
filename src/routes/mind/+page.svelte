<script>
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import Seo from '#components/general/seo.svelte';
	import { siteOrigin } from '#lib/js/config.js';
	import { chapters, cover, ending } from '#lib/data/mind.js';
	import { clamp, mulberry32, smoothstep } from '#lib/mind/noise.js';
	import { FIGURES } from '#lib/mind/figures.js';
	import { createSky } from '#lib/mind/sky.js';
	import { buildThread } from '#lib/mind/thread.js';

	/**
	 * One night, top to bottom. The words are ordinary text in the page; a
	 * canvas fixed behind them paints the ink, the weather and the orange line
	 * (see $lib/mind/sky.js). Here and there the page leaves an empty box, and
	 * the orange line draws a picture in it on its way past (the figures are in
	 * $lib/mind/figures.js). As the page scrolls, each thought is told how far
	 * up the window it has got (--p) and how present it is (--v), and its own
	 * CSS decides what to do with that; in the stormy chapters the whole page
	 * rocks, words and ink together, about the middle of the window.
	 *
	 * The cover has no title to read: where one would be, the line draws a
	 * face, against the clock rather than the scroll, and everything else on
	 * the page hangs from the tear that leaves it.
	 */

	let mind = $state();
	let canvas = $state();
	// Set once the script is driving the page. Without it (no script, or reduced
	// motion) every thought simply sits where it is, fully visible.
	let live = $state(false);
	// The canvas has taken over painting the night.
	let ready = $state(false);
	let active = $state(-1);
	let auto = $state(false);
	let seconds = $state('00');

	// The face the page opens on.
	const portrait = FIGURES.mind;

	const pieces = (say) =>
		typeof say === 'string'
			? [{ t: say }]
			: say.map((piece) => (typeof piece === 'string' ? { t: piece } : piece));

	function place(thought) {
		const style = [`--gap:${thought.gap ?? 24}`];
		if (thought.at !== undefined) style.push(`--x:${thought.at}`);
		if (thought.w) style.push(`--w:${thought.w}rem`);
		if (thought.turn) style.push(`--turn:${thought.turn}deg`);
		if (thought.depth) style.push(`--depth:${thought.depth}px`);
		return style.join(';');
	}

	// Where a word ends up once its sentence has come apart: up and away, each its own way.
	function stray(index, seed) {
		const rand = mulberry32(seed * 131 + index * 17 + 5);
		const dx = (rand() - 0.5) * 9;
		const dy = -(0.6 + rand() * 4.2);
		const dr = (rand() - 0.5) * 64;
		return `--dx:${dx.toFixed(2)}em;--dy:${dy.toFixed(2)}em;--dr:${dr.toFixed(1)}deg`;
	}

	onMount(() => {
		const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const sky = createSky(canvas, { still });

		let width = 1;
		let height = 1;
		let pageTop = 0;
		/** @type {any[]} */
		let boxes = [];
		/** @type {any[]} */
		let thoughts = [];
		/** @type {any[]} */
		let fixtures = [];

		let raf = 0;
		let lastTime = performance.now();
		let lastScroll = NaN;
		let stale = true;
		let busy = false;
		let tilting = false;
		let carry = 0;
		let remeasure = 0;

		function readColors() {
			const style = getComputedStyle(mind);
			sky.setColors({
				night: style.getPropertyValue('--night').trim(),
				ink: style.getPropertyValue('--night-ink').trim(),
				accent: style.getPropertyValue('--color-accent').trim() || '#f9411f'
			});
			stale = true;
		}

		// The box round a thought's words (not its block, which is often wider), and round its last line.
		function words(el, frame) {
			const range = document.createRange();
			range.selectNodeContents(el);
			let rects = [...range.getClientRects()].filter((rect) => rect.width > 1 && rect.height > 1);
			if (!rects.length) rects = [el.getBoundingClientRect()];
			const round = (list) => {
				const left = Math.min(...list.map((rect) => rect.left));
				const top = Math.min(...list.map((rect) => rect.top));
				const right = Math.max(...list.map((rect) => rect.right));
				const bottom = Math.max(...list.map((rect) => rect.bottom));
				return { x: left - frame.left, y: top - frame.top, w: right - left, h: bottom - top };
			};
			const floor = Math.max(...rects.map((rect) => rect.bottom));
			const lastLine = rects.filter((rect) => rect.bottom > floor - rect.height * 0.5);
			return {
				...round(rects),
				last: round(lastLine),
				em: parseFloat(getComputedStyle(el).fontSize)
			};
		}

		// Where everything is, in the page's own pixels, read with every tilt and drift switched off.
		function measure() {
			mind.classList.add('measuring');
			const frame = mind.getBoundingClientRect();
			pageTop = frame.top + window.scrollY;
			width = mind.clientWidth;
			height = window.innerHeight;
			sky.resize();

			boxes = [...mind.querySelectorAll('.chapter')].map((el, index) => {
				const rect = el.getBoundingClientRect();
				const top = rect.top - frame.top;
				el.style.setProperty('--top', `${top.toFixed(1)}px`);
				const chapter = index === 0 ? { night: true, rain: cover.rain } : chapters[index - 1];
				return {
					top,
					bottom: top + rect.height,
					night: Boolean(chapter.night),
					rain: chapter.rain ?? 0,
					dust: chapter.dust ?? 0,
					sway: chapter.sway ?? 0
				};
			});

			const anchors = [];
			const passed = [];
			thoughts = [...mind.querySelectorAll('.thought')].map((el) => {
				const rect = el.getBoundingClientRect();
				const top = rect.top - frame.top;
				if (el.dataset.draw) {
					// Room left for a picture: the line is told which one, and where.
					anchors.push({
						kind: 'draw',
						figure: el.dataset.draw,
						opens: 'opens' in el.dataset,
						x: rect.left - frame.left,
						y: top,
						w: rect.width,
						h: rect.height
					});
				} else if (el.dataset.thread) {
					anchors.push({ kind: el.dataset.thread, ...words(el, frame) });
				} else {
					// Words the line has no business with: it will go round them.
					passed.push(words(el, frame));
				}
				return {
					el,
					top,
					bottom: top + rect.height,
					scatter: el.dataset.scatter,
					flash: 'flash' in el.dataset,
					below: undefined,
					v: -1,
					p: -9
				};
			});

			fixtures = [...mind.querySelectorAll('[data-ui]')].map((el) => {
				const rect = el.getBoundingClientRect();
				return { el, y: rect.top + rect.height / 2, night: undefined };
			});

			mind.classList.remove('measuring');

			// Night chapters that touch are one flood of ink, not two with a seam.
			const zones = [];
			for (const box of boxes) {
				if (!box.night) continue;
				const last = zones.at(-1);
				if (last && Math.abs(last.bottom - box.top) < 1) last.bottom = box.bottom;
				else zones.push({ top: box.top, bottom: box.bottom });
			}

			sky.setScene({
				zones,
				weather: boxes,
				thread: buildThread(anchors, {
					width,
					weight: clamp(width / 520, 1.7, 2.6),
					avoid: passed
				})
			});
			stale = true;
		}

		function tell(thought, scroll) {
			const top = thought.top - scroll;
			const bottom = thought.bottom - scroll;
			const style = thought.el.style;

			if (bottom < -height * 0.4 || top > height * 1.4) {
				if (thought.v !== 0) {
					thought.v = 0;
					style.setProperty('--v', '0');
				}
				return;
			}

			// It arrives as its top climbs clear of the bottom of the window, and goes as its foot nears the top.
			const v =
				smoothstep(height * 0.97, height * 0.76, top) *
				smoothstep(-height * 0.04, height * 0.13, bottom);
			const p = 1 - (top + bottom) / 2 / height;

			if (Math.abs(v - thought.v) > 0.004) {
				thought.v = v;
				style.setProperty('--v', v.toFixed(3));
			}
			if (Math.abs(p - thought.p) > 0.002) {
				thought.p = p;
				style.setProperty('--p', p.toFixed(3));
				// A sentence that comes apart waits until it is most of the way up the window.
				if (thought.scatter) style.setProperty('--s', smoothstep(0.58, 1, p).toFixed(3));
			}
			if (thought.flash) {
				const below = p < 0.42;
				if (thought.below === true && !below) sky.strike();
				thought.below = below;
			}
		}

		function frame(now) {
			raf = requestAnimationFrame(frame);
			const dt = Math.min(0.05, (now - lastTime) / 1000);
			lastTime = now;

			if (auto) {
				// About the pace of reading it aloud.
				carry += 62 * dt;
				const whole = Math.floor(carry);
				if (whole) {
					carry -= whole;
					window.scrollTo({ top: window.scrollY + whole, behavior: 'instant' });
				}
				if (window.scrollY + height >= document.documentElement.scrollHeight - 2) auto = false;
			}

			const scrollY = window.scrollY;
			if (scrollY === lastScroll && !busy && !stale) return;
			lastScroll = scrollY;
			stale = false;

			const scroll = scrollY - pageTop;
			const centre = scroll + height / 2;
			const time = now / 1000;

			// Which chapter the middle of the window is in, and how hard that chapter rocks here:
			// not at all near its edges, fully once you are well inside.
			let current = -1;
			let sway = 0;
			boxes.forEach((box, index) => {
				if (centre < box.top || centre >= box.bottom) return;
				current = index;
				sway =
					box.sway *
					smoothstep(height * 0.3, height * 0.9, centre - box.top) *
					smoothstep(height * 0.3, height * 0.9, box.bottom - centre);
			});
			if (current - 1 !== active) active = current - 1;

			// Scrolling rocks it; left alone, it still rolls a little.
			const degrees = still
				? 0
				: sway * (Math.sin(centre / 310) * 0.8 + Math.sin(time * 0.55) * 0.2);
			const tilted = Math.abs(degrees) > 0.004;
			if (tilted !== tilting) {
				tilting = tilted;
				mind.classList.toggle('tilting', tilted);
			}
			if (tilted) {
				mind.style.setProperty('--tilt', `${degrees.toFixed(3)}deg`);
				mind.style.setProperty('--pivot', `${centre.toFixed(1)}px`);
			}

			if (!still) for (const thought of thoughts) tell(thought, scroll);

			// The page's own controls sit over paper one moment and ink the next.
			for (const fixture of fixtures) {
				const y = scroll + fixture.y;
				const night = boxes.some((box) => box.night && y >= box.top && y < box.bottom);
				if (night !== fixture.night) {
					fixture.night = night;
					fixture.el.dataset.on = night ? 'night' : 'day';
				}
			}

			busy = sky.draw({
				scroll,
				tilt: (degrees * Math.PI) / 180,
				time,
				dt
			});
			if (sway > 0 && !still) busy = true;
		}

		function queueMeasure() {
			clearTimeout(remeasure);
			remeasure = setTimeout(measure, 120);
		}

		// Any sign of the reader steering hands the scrolling back to them.
		const steer = (event) => {
			if (event.type === 'keydown') {
				const keys = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'];
				if (!keys.includes(event.key)) return;
			}
			auto = false;
		};

		readColors();
		measure();
		ready = true;
		live = !still;
		raf = requestAnimationFrame(frame);

		// The clock runs, and gets nowhere.
		const tick = () => (seconds = String(new Date().getSeconds()).padStart(2, '0'));
		tick();
		const clock = setInterval(tick, 1000);

		const themeWatch = new MutationObserver(readColors);
		themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

		// A late font moves every line below it.
		let lastHeight = mind.offsetHeight;
		const sizeWatch = new ResizeObserver(() => {
			if (mind.offsetHeight === lastHeight) return;
			lastHeight = mind.offsetHeight;
			queueMeasure();
		});
		sizeWatch.observe(mind);
		document.fonts?.addEventListener('loadingdone', queueMeasure);

		window.addEventListener('resize', queueMeasure);
		window.addEventListener('wheel', steer, { passive: true });
		window.addEventListener('touchmove', steer, { passive: true });
		window.addEventListener('keydown', steer);

		return () => {
			cancelAnimationFrame(raf);
			clearTimeout(remeasure);
			clearInterval(clock);
			themeWatch.disconnect();
			sizeWatch.disconnect();
			document.fonts?.removeEventListener('loadingdone', queueMeasure);
			window.removeEventListener('resize', queueMeasure);
			window.removeEventListener('wheel', steer);
			window.removeEventListener('touchmove', steer);
			window.removeEventListener('keydown', steer);
		};
	});
</script>

<svelte:head>
	<Seo
		title="Mind | Abdulmumin Yaqeen"
		description="One night inside my head, from 3:07 am to morning. Nothing in here is in order."
		canonical={`${siteOrigin}/mind`}
	/>
</svelte:head>

{#snippet said(say)}
	{#each pieces(say) as piece, index (index)}
		{#if piece.post}
			<a class="link" href={resolve('/blog/[slug]', { slug: piece.post })}>{piece.t}</a>
		{:else if piece.mark}
			<mark>{piece.t}</mark>
		{:else}
			{piece.t}
		{/if}
	{/each}
{/snippet}

<div class="mind" class:live class:ready bind:this={mind}>
	<canvas class="sky" bind:this={canvas} aria-hidden="true"></canvas>

	<!-- The cover is already inside the night. No title: the line draws a face where one would be. -->
	<header class="chapter cover night">
		<h1 class="sr-only">{cover.title}</h1>
		<!-- --ratio is the shape of the face's box; --fall is how far across it the tear comes down. -->
		<div
			class="page-column opening"
			style={`--ratio:${(100 / portrait.height).toFixed(4)};--fall:${(portrait.points.at(-1)[0] / 100).toFixed(4)}`}
		>
			<p class="plate-time clock thought" aria-hidden="true">{cover.time}:{seconds} am</p>
			<div class="thought sketch portrait" data-draw="mind" data-opens aria-hidden="true"></div>
			<p class="lead thought type-lead text-balance">{cover.lead}</p>
		</div>
	</header>

	{#each chapters as chapter, index (chapter.id)}
		<section
			id={chapter.id}
			class="chapter"
			class:night={chapter.night}
			aria-labelledby={`${chapter.id}-name`}
		>
			<div class="stage">
				<header class="plate thought col">
					<p class="plate-time">{chapter.time}</p>
					<h2 id={`${chapter.id}-name`} class="type-title">{chapter.name}</h2>
				</header>

				{#each chapter.thoughts as thought, at (at)}
					{#if thought.draw}
						<!-- Nothing but room: the orange line draws the picture here as it goes by. -->
						<div
							class="thought sketch"
							class:col={thought.at === undefined}
							style={`${place(thought)};--ratio:${(100 / FIGURES[thought.draw].height).toFixed(3)}`}
							data-draw={thought.draw}
							aria-hidden="true"
						></div>
					{:else}
						<p
							class="thought v-{thought.voice ?? 'main'} s-{thought.size ?? 'm'} {thought.fx
								? `fx-${thought.fx}`
								: ''}"
							class:col={thought.at === undefined}
							style={place(thought)}
							data-thread={thought.thread}
							data-scatter={thought.fx === 'scatter' ? 'words' : undefined}
							data-flash={thought.flash ? '' : undefined}
						>
							{#if thought.lines}
								{#each thought.lines as line, row (row)}
									<span class="line" style={`--i:${row}`}>{line}</span>
								{/each}
							{:else if thought.fx === 'scatter'}
								{#each thought.say.split(' ') as word, nth (nth)}
									<span class="w" style={stray(nth, index + 11)}>{word}</span>{' '}
								{/each}
							{:else}
								{@render said(thought.say)}
							{/if}
						</p>
					{/if}
				{/each}

				{#if index === chapters.length - 1}
					<footer class="ending thought col">
						<p class="v-mono">{ending}</p>
						<p class="ways">
							<a class="tiny-link" href={resolve('/')}>back to the tidy part</a>
							<span aria-hidden="true">/</span>
							<a class="tiny-link" href={resolve('/blog')}>writing</a>
							<span aria-hidden="true">/</span>
							<a class="tiny-link" href={resolve('/work')}>work</a>
						</p>
					</footer>
				{/if}
			</div>
		</section>
	{/each}

	<!-- The hours, down the side. -->
	<nav class="hours" aria-label="Chapters">
		{#each chapters as chapter, index (chapter.id)}
			<a
				href={`#${chapter.id}`}
				class:here={active === index}
				aria-current={active === index ? 'true' : undefined}
				aria-label={`${chapter.time}, ${chapter.name}`}
				title={`${chapter.time} · ${chapter.name}`}
				data-ui
			>
				<svg class="circled" viewBox="0 0 40 40" aria-hidden="true">
					<path
						pathLength="100"
						d="M22 5.5C12.5 4 5 11 5.5 20.500C6 30 13.500 36 22 34.500C30.500 33 35.500 26 34.500 17.500C33.600 10.500 28 6 20.500 6.500"
					/>
				</svg>
				<span>{index + 1}</span>
			</a>
		{/each}
	</nav>

	<button type="button" class="auto" aria-pressed={auto} onclick={() => (auto = !auto)} data-ui>
		<svg viewBox="0 0 24 24" aria-hidden="true">
			<path
				class="box"
				d="M4.600 5.200C9.500 4.300 14.800 4.500 19.500 4.900C20 9.600 19.800 14.700 19.300 19.400C14.600 20 9.400 19.800 4.900 19.300C4.200 14.600 4.200 9.700 4.600 5.200Z"
			/>
			<path class="tick" pathLength="100" d="M7.500 12.300L11 16.300L18.300 6.200" />
		</svg>
		scroll for me
	</button>
</div>

<style>
	.mind {
		/* Night is the site's ink, a shade deeper; what is written on it is the paper. */
		--night: #131110;
		--night-ink: #f4ede5;
		--hand: 'Virgil', 'Comic Mono', cursive;

		position: relative;
		/* A strip of paper under the nav, for the ink's brushed edge and what it flicked off. */
		padding-top: 2.25rem;
		/* Keeps the fixed canvas and controls inside this page: they stop at the nav and the footer. */
		clip-path: inset(0);
	}

	/* Until the canvas is painting the night, night is a plain dark block: the words on it are
	   light, and must never be left on bare paper. */
	.mind:not(.ready) .chapter.night {
		background: var(--night);
	}

	:global(.dark) .mind {
		--night: #070606;
		--night-ink: #f5f5f4;
	}

	.sky {
		position: fixed;
		top: 0;
		left: 0;
		width: 100%;
		height: 100vh;
		height: 100lvh;
		pointer-events: none;
	}

	/* ---------------------------------------------------------------------
	   Chapters. Each sets the three strengths of ink its words are written in.
	   --------------------------------------------------------------------- */
	.chapter {
		--ink: var(--color-text-main);
		--ink-2: var(--color-text-body);
		--ink-3: var(--color-text-faint);

		position: relative;
		padding: 22svh 0 30svh;
		color: var(--ink);
		/* The middle of the window, wherever in this chapter that currently is. */
		transform-origin: 50% calc(var(--pivot, 0px) - var(--top, 0px));
	}

	.chapter.night {
		--ink: var(--night-ink);
		--ink-2: color-mix(in srgb, var(--night-ink) 80%, transparent);
		--ink-3: color-mix(in srgb, var(--night-ink) 54%, transparent);
	}

	.mind:global(.tilting) .chapter {
		transform: rotate(var(--tilt, 0deg));
	}

	/* While the page is being measured nothing may be tipped, lifted or strayed. */
	.mind:global(.measuring) :global(*) {
		transform: none !important;
		translate: none !important;
		rotate: none !important;
	}

	/* The first screen: the clock, the face the line draws, and one sentence. The rest of it is
	   left empty, for the tear to fall through. */
	.cover {
		min-height: calc(100svh - 5.75rem);
		padding: clamp(1.75rem, 6svh, 4rem) 0 4svh;
	}

	/* The face is as tall as the window allows and as wide as that makes it. On a narrow screen
	   it sits to the right, so the sentence under it has the room to the left of the tear. */
	.opening {
		--portrait: min(calc(min(58svh, 34rem) * var(--ratio)), 68%);
		--inset: calc(100% - var(--portrait));
	}

	.clock {
		font-variant-numeric: tabular-nums;
	}

	.portrait {
		width: var(--portrait);
		margin-left: var(--inset);
	}

	.cover .lead {
		/* Clear of where the tear comes down. */
		max-width: calc(var(--inset) + var(--portrait) * var(--fall) - 1.75rem);
		margin-top: 1.5rem;
	}

	@media (width >= 48rem) {
		/* With room, the sentence stands beside the face, on the ground it stands on. */
		.opening {
			display: grid;
			grid-template-columns: minmax(0, 1fr) var(--portrait);
			column-gap: 2rem;
		}

		.clock {
			grid-area: 1 / 1;
		}

		.portrait {
			grid-area: 1 / 2 / span 2;
			width: auto;
			margin-left: 0;
		}

		.cover .lead {
			grid-area: 2 / 1;
			align-self: end;
			max-width: none;
			margin-top: 0;
		}
	}

	/* The footer's garden is the last thing on the page; morning leads straight into it. */
	.chapter:last-of-type {
		padding-bottom: 14svh;
	}

	.stage {
		max-width: 78rem;
		margin-inline: auto;
		padding-inline: 1.5rem;
	}

	/* ---------------------------------------------------------------------
	   A thought: placed by --x and --w, spaced by --gap, tipped by --turn.
	   --v (how present) and --p (how far up the window) come from the script.
	   --------------------------------------------------------------------- */
	.thought {
		--v: 1;
		--p: 0.5;
		--s: 0;
	}

	.stage .thought {
		width: min(var(--w, 39rem), 100%);
		margin-block: calc(var(--gap, 24) * 1svh) 0;
		margin-left: calc((100% - min(var(--w, 39rem), 100%)) * var(--x, 0));
		rotate: var(--turn, 0deg);
		text-wrap: balance;
	}

	/* In the column every other page of the site is set in. */
	.stage .thought.col {
		width: min(39rem, 100%);
		margin-inline: auto;
	}

	.live .thought {
		opacity: var(--v);
		translate: 0 calc((1 - var(--v)) * 1.25rem + (0.5 - var(--p)) * var(--depth, 0px));
	}

	.plate {
		--gap: 0;
	}

	/* An empty box the shape of the picture that gets drawn in it. */
	.sketch {
		aspect-ratio: var(--ratio);
	}

	.plate-time {
		margin-bottom: 0.5rem;
		color: var(--ink-3);
		font-family: var(--site-font-code);
		font-size: 0.75rem;
		letter-spacing: 0.04em;
	}

	/* The voices. */
	.v-main,
	.v-loud {
		font-family: var(--site-font-display);
		font-size: 1.375rem;
		line-height: 1.3;
	}

	.v-main.s-s {
		font-size: 1.0625rem;
		line-height: 1.45;
	}

	.v-main.s-l,
	.v-loud.s-l {
		font-size: 1.875rem;
		line-height: 1.15;
	}

	.v-main.s-xl {
		font-size: clamp(2.125rem, 1.2rem + 3.9vw, 4.5rem);
		line-height: 1.05;
		letter-spacing: -0.012em;
	}

	.v-loud {
		font-weight: 800;
		line-height: 0.98;
		letter-spacing: -0.01em;
		text-transform: uppercase;
	}

	.v-loud.s-xl {
		font-size: clamp(2.75rem, 1rem + 8vw, 7.5rem);
		line-height: 0.9;
		letter-spacing: -0.03em;
	}

	.v-hand {
		color: var(--ink-2);
		font-family: var(--hand);
		font-size: 1.25rem;
		line-height: 1.3;
	}

	.v-mono {
		color: var(--ink-2);
		font-family: var(--site-font-code);
		font-size: 0.875rem;
		line-height: 1.65;
	}

	.v-mono.s-s {
		color: var(--ink-3);
		font-size: 0.8125rem;
	}

	@media (width >= 48rem) {
		.v-main,
		.v-loud {
			font-size: 1.875rem;
		}

		.v-main.s-s {
			font-size: 1.25rem;
		}

		.v-main.s-l {
			font-size: 2.5rem;
		}

		.v-loud.s-l {
			font-size: clamp(2.5rem, 1rem + 3.4vw, 3.75rem);
		}

		.v-hand {
			font-size: 1.5rem;
		}

		.v-mono {
			font-size: 1rem;
		}

		.v-mono.s-s {
			font-size: 0.875rem;
		}
	}

	.mind :global(.link) {
		color: inherit;
	}

	/* Marker pen, swiped across as the line comes up the window. */
	mark {
		color: inherit;
		background: linear-gradient(
				color-mix(in srgb, var(--color-accent) 46%, transparent),
				color-mix(in srgb, var(--color-accent) 46%, transparent)
			)
			no-repeat 0 92% / 100% 0.36em;
	}

	.live mark {
		background-size: calc(clamp(0, (var(--p) - 0.3) * 5, 1) * 100%) 0.36em;
	}

	/* ---------------------------------------------------------------------
	   What a thought does on its way up.
	   --------------------------------------------------------------------- */

	/* Lines that arrive one at a time, like something being typed out. */
	.line {
		display: block;
	}

	.live .fx-type .line {
		opacity: clamp(0, (var(--p) - 0.17 - var(--i) * 0.045) * 18, 1);
	}

	/* It says itself again, further off each time. */
	.live .fx-echo {
		--e: clamp(0, (var(--p) - 0.24) * 2.2, 1);
		text-shadow:
			calc(var(--e) * 0.9em) calc(var(--e) * 0.55em) 0
				color-mix(in srgb, currentColor 40%, transparent),
			calc(var(--e) * 1.8em) calc(var(--e) * 1.1em) 0
				color-mix(in srgb, currentColor 17%, transparent);
	}

	/* The orange line crosses it out as it passes; after that it is only half there. */
	.live .fx-struck {
		opacity: calc(var(--v) * clamp(0.36, 2.1 - var(--p) * 3.4, 1));
	}

	/* The sentence loses its thread: every word goes its own way. */
	.w {
		display: inline-block;
	}

	.live [data-scatter] .w {
		opacity: calc(1 - var(--s) * 0.92);
		translate: calc(var(--s) * var(--dx)) calc(var(--s) * var(--dy));
		rotate: calc(var(--s) * var(--dr));
	}

	.ending {
		--gap: 26;
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.ways {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		color: var(--ink-3);
		font-size: 0.75rem;
	}

	/* ---------------------------------------------------------------------
	   The page's own controls: fixed, and re-inked by the script (data-on)
	   depending on whether paper or night is behind them.
	   --------------------------------------------------------------------- */
	[data-ui] {
		color: var(--color-text-faint);
		transition: color 240ms ease;
	}

	[data-ui]:global([data-on='night']) {
		color: color-mix(in srgb, var(--night-ink) 56%, transparent);
	}

	[data-ui]:hover,
	[data-ui].here,
	[data-ui][aria-pressed='true'] {
		color: var(--color-text-main);
	}

	[data-ui]:global([data-on='night']):hover,
	[data-ui]:global([data-on='night']).here,
	[data-ui]:global([data-on='night'])[aria-pressed='true'] {
		color: var(--night-ink);
	}

	.hours {
		position: fixed;
		top: 0;
		right: max(0.75rem, env(safe-area-inset-right));
		bottom: 0;
		display: none;
		flex-direction: column;
		justify-content: center;
		font-family: var(--hand);
		font-size: 1.0625rem;
	}

	@media (width >= 48rem) {
		.hours {
			display: flex;
		}
	}

	.hours a {
		position: relative;
		display: grid;
		place-items: center;
		width: 2.5rem;
		height: 2.5rem;
	}

	/* The hour you are in is ringed, by hand. */
	.circled {
		position: absolute;
		inset: 0.15rem;
		overflow: visible;
		fill: none;
		stroke: var(--color-accent);
		stroke-width: 1.7;
		stroke-linecap: round;
		stroke-dasharray: 100;
		stroke-dashoffset: 100;
		transition: stroke-dashoffset 420ms ease;
	}

	.hours a.here .circled {
		stroke-dashoffset: 0;
	}

	.auto {
		position: fixed;
		bottom: max(1rem, env(safe-area-inset-bottom));
		left: max(1.25rem, env(safe-area-inset-left));
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.25rem;
		font-family: var(--hand);
		font-size: 0.9375rem;
		cursor: pointer;
	}

	.auto svg {
		width: 1.25rem;
		height: 1.25rem;
		overflow: visible;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.auto .tick {
		stroke: var(--color-accent);
		stroke-width: 2.2;
		stroke-dasharray: 100;
		stroke-dashoffset: 100;
		transition: stroke-dashoffset 260ms ease;
	}

	.auto[aria-pressed='true'] .tick {
		stroke-dashoffset: 0;
	}

	@media (prefers-reduced-motion: reduce) {
		.auto {
			display: none;
		}
	}
</style>

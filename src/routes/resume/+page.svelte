<script>
	import { asset } from '$app/paths';
	import Seo from '#components/general/seo.svelte';
	import { experience } from '#lib/data/experience.js';

	const external = { target: '_blank', rel: 'noopener noreferrer' };

	// Written out in full: on paper there is nothing to click.
	const contacts = [
		{ text: 'abdulmuminyqn@gmail.com', href: 'mailto:abdulmuminyqn@gmail.com' },
		{ text: 'yaqeen.me', href: 'https://yaqeen.me' },
		{ text: 'github.com/Abdulmumin1', href: 'https://github.com/Abdulmumin1' },
		{ text: 'linkedin.com/in/abdulmuminyqn', href: 'https://linkedin.com/in/abdulmuminyqn' }
	];

	const selected = [
		{
			name: 'ai-query',
			href: 'https://ai-query.dev',
			line: 'A Python SDK for stateful AI agents: WebSocket, SSE and REST, typed tools, agent-to-agent RPC.'
		},
		{
			name: 'chump',
			href: 'https://chmp.dev',
			line: 'A coding agent with CLI, web and mobile clients, built on ai-query, with persistent sessions.'
		},
		{
			name: 'lmfetch',
			href: 'https://github.com/Abdulmumin1/lmfetch',
			line: 'A CLI and MCP tool that ranks the files of a codebase against a token budget, for LLMs.'
		},
		{
			name: 'smol.router',
			href: 'https://github.com/Abdulmumin1/smol.router',
			line: 'A routing model that predicts the smallest language model able to answer a prompt correctly.'
		},
		{
			name: 'onlocal.dev',
			href: 'https://onlocal.dev',
			line: 'A localhost tunnel on Workers and Durable Objects, with a CLI, an SDK and a desktop app.'
		},
		{
			name: 'DevCanvas',
			href: 'https://devcanvas.dev',
			line: 'An AI-powered canvas for describing and generating frontend interfaces.'
		},
		{
			name: 'Littlestats',
			href: 'https://littlestats.click',
			line: 'Lightweight web analytics for solo creators and small products.'
		}
	];

	const skills = [
		{ label: 'Languages', items: 'TypeScript, JavaScript, Python, Rust' },
		{ label: 'Platforms', items: 'Cloudflare Workers, Durable Objects, AWS, SvelteKit, React' },
		{ label: 'Interfaces', items: 'REST APIs, WebSockets, SSE, OAuth, MCP, LLM APIs' },
		{ label: 'Practice', items: 'SDK design, CLI tools, DevOps' }
	];
</script>

<svelte:head>
	<Seo
		title="Résumé | Abdulmumin (Yaqeen) Abdulkarim"
		description="The résumé of Abdulmumin (Yaqeen) Abdulkarim, a product engineer who builds infrastructure for AI agents, developer tools and the products on top of them."
	/>
</svelte:head>

<!--
	The résumé, as a page of the site: the same column, type and hanging dates.
	Printed, it is one Letter page: the dates move into a column on the left
	and everything is set smaller (see the print rules below). The PDF linked
	here is that print, saved to /static. Print it again when this changes.
-->
<article class="page resume">
	<header class="head">
		<h1 class="type-title">Abdulmumin <span class="nick">(Yaqeen)</span> Abdulkarim</h1>
		<p class="tagline type-body">
			Product engineer. Infrastructure for AI agents, developer tools, and the products on top of
			them.
		</p>
		<p class="contacts type-small">
			{#each contacts as contact (contact.href)}
				<a class="link" href={contact.href}>{contact.text}</a>
			{/each}
		</p>
		<a class="pdf tiny-link" href={asset('/abdulmumin-yaqeen-resume.pdf')} download>
			download as pdf ↓
		</a>
	</header>

	<p class="summary type-body text-pretty">
		I build backends, agent runtimes, CLIs, SDKs, and the glue around product systems. Most of my
		work sits around AI agents, integrations and developer tools: production systems that need
		someone comfortable moving between product details and low-level debugging.
	</p>

	<section aria-labelledby="resume-experience">
		<h2 id="resume-experience" class="section-heading">Experience</h2>
		<div class="entries">
			{#each experience as job (job.id)}
				<div class="entry hang-row">
					<div class="when hang-meta">
						<span class="years">{job.years}</span>
						<span class="dates">{job.dates}</span>
					</div>
					<div class="what">
						<div class="title">
							<h3 class="type-list">
								{job.role},
								{#if job.href}
									<a class="link place" href={job.href} {...external}>{job.place}</a>
								{:else}
									<span class="place">{job.place}</span>
								{/if}
							</h3>
							<p class="terms type-small">
								<span class="dates">{job.dates}</span>
								{#if job.terms}
									<span class="sep dates" aria-hidden="true">·</span>
									{job.terms}
								{/if}
							</p>
						</div>
						<ul class="points type-ui">
							{#each job.points as point (point)}
								<li>{point}</li>
							{/each}
						</ul>
					</div>
				</div>
			{/each}
		</div>
	</section>

	<section aria-labelledby="resume-work">
		<h2 id="resume-work" class="section-heading">Selected work</h2>
		<div class="entries tight">
			{#each selected as project (project.name)}
				<div class="entry hang-row">
					<div class="when hang-meta" aria-hidden="true"></div>
					<p class="project type-ui">
						<a class="link name" href={project.href} {...external}>{project.name}</a>
						<span>{project.line}</span>
					</p>
				</div>
			{/each}
		</div>
	</section>

	<section aria-labelledby="resume-skills">
		<h2 id="resume-skills" class="section-heading">Skills</h2>
		<div class="entries tight">
			{#each skills as group (group.label)}
				<div class="entry hang-row">
					<div class="when label hang-meta">{group.label}</div>
					<p class="project type-ui"><span>{group.items}</span></p>
				</div>
			{/each}
		</div>
	</section>
</article>

<style>
	/* Colour, to find your way down the page: the accent marks the nickname,
	   the section headings and the bullets; a deeper rust (the site's own
	   code colour, readable at small sizes) marks every company, project and
	   skill group, so the eye can run down the names. */
	.resume {
		--mark: #b4380f;
		display: flex;
		flex-direction: column;
		gap: var(--gap-section);
	}

	:global(.dark) .resume {
		--mark: #ff8563;
	}

	.nick {
		color: var(--color-accent);
	}

	.resume h2 {
		padding-bottom: 0.5rem;
		border-bottom: 1px solid color-mix(in srgb, var(--color-accent) 35%, transparent);
		color: var(--color-accent);
	}

	.resume .place,
	.resume .name {
		color: var(--mark);
	}

	.resume .name {
		font-weight: 500;
	}

	.resume .when.label {
		color: var(--mark);
		font-style: normal;
	}

	.head {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.5rem;
	}

	h1 {
		margin: 0 0 0.25rem;
		color: var(--color-text-main);
	}

	.tagline,
	.contacts,
	.summary,
	.terms,
	.project {
		margin: 0;
	}

	.tagline {
		color: var(--color-text-muted);
		text-wrap: balance;
	}

	.contacts {
		display: flex;
		flex-wrap: wrap;
		gap: 0.125rem 1.125rem;
		color: var(--color-text-muted);
	}

	.sep {
		color: var(--color-text-faint);
	}

	.pdf {
		margin-top: 0.5rem;
	}

	.summary {
		color: var(--color-text-body);
	}

	.entries {
		display: flex;
		flex-direction: column;
		gap: 1.75rem;
	}

	.entries.tight {
		gap: var(--gap-row);
	}

	/* The years hang in the margin where there is one. Where there is not, the
	   line under the role carries the dates, so the years are not said twice. */
	.when .dates {
		display: none;
	}

	@media (width < 60rem) {
		.when:not(.label) {
			display: none;
		}
	}

	.title {
		display: flex;
		flex-direction: column;
		gap: 0.125rem;
	}

	h3 {
		margin: 0;
		color: var(--color-text-main);
		font-weight: 400;
	}

	.terms {
		color: var(--color-text-faint);
	}

	.terms .sep {
		margin-inline: 0.25em;
	}

	.points {
		display: flex;
		flex-direction: column;
		gap: 0.375rem;
		margin: 0.625rem 0 0;
		padding-left: 1.1rem;
		color: var(--color-text-body);
		list-style: disc;
		text-wrap: pretty;
	}

	.points li::marker {
		color: var(--color-accent);
	}

	.project {
		color: var(--color-text-muted);
		text-wrap: pretty;
	}

	.project .link {
		margin-right: 0.25em;
	}

	/* On paper: one Letter page, in ink on white whatever the theme. The nav,
	   the footer and the site's fixed ornaments stay off it. */
	@page {
		size: Letter;
		margin: 0.45in 0.6in;
	}

	@media print {
		:global(html:has(.resume)) {
			--color-surface: #fff;
			--color-text-main: #1c1917;
			--color-text-body: #33302d;
			--color-text-muted: #57534e;
			--color-text-faint: #78716c;
			--color-border: #d6d3d1;
			background: #fff;
			/* The theme sets this on the element itself; paper is always light. */
			color-scheme: light !important;
		}

		.resume,
		:global(.dark) .resume {
			--mark: #b4380f;
		}

		:global(html:has(.resume) body),
		:global(html:has(.resume) #layout-wrapper) {
			display: block;
			min-height: 0;
			overflow: visible;
			background: #fff;
		}

		:global(html:has(.resume) #layout-wrapper > :not(main)),
		:global(html:has(.resume) body > div > :not(#layout-wrapper)) {
			display: none !important;
		}

		.resume {
			max-width: none;
			padding: 0;
			gap: 11pt;
			font-size: 9pt;
			line-height: 1.38;
		}

		.pdf {
			display: none;
		}

		/* Everything keeps to a column that leaves the dates a margin of their own. */
		.head,
		.summary,
		h2 {
			margin-left: 1.4in;
		}

		.head {
			gap: 2pt;
		}

		h1 {
			margin: 0;
			font-size: 22pt;
			line-height: 1.1;
		}

		.tagline {
			font-size: 10pt;
			line-height: 1.38;
		}

		.contacts {
			gap: 0 11pt;
			font-size: 8.5pt;
			line-height: 1.38;
		}

		.contacts .link,
		.project .link,
		h3 .link {
			text-decoration: none;
		}

		.summary {
			font-size: 9pt;
			line-height: 1.38;
		}

		h2 {
			margin-bottom: 6pt;
			padding-bottom: 2.5pt;
			font-size: 12pt;
			line-height: 1.2;
		}

		.entries {
			gap: 6pt;
		}

		.entries.tight {
			gap: 2.5pt;
		}

		.entry {
			display: grid;
			/* Wide enough for "Mar 2020 – Feb 2021" in any browser's italic. */
			grid-template-columns: 1.2in minmax(0, 1fr);
			column-gap: 0.2in;
			align-items: baseline;
			margin-left: 0;
			break-inside: avoid;
		}

		.when,
		.when:not(.label) {
			display: flex;
			justify-content: flex-end;
			font-size: 8pt;
			line-height: 1.38;
		}

		.when .years {
			display: none;
		}

		.when .dates {
			display: inline;
		}

		.title {
			flex-direction: row;
			flex-wrap: wrap;
			align-items: baseline;
			gap: 0 7pt;
		}

		h3 {
			font-size: 10.5pt;
			line-height: 1.3;
		}

		.terms {
			font-size: 8pt;
			line-height: 1.38;
		}

		.terms .dates {
			display: none;
		}

		.points {
			gap: 1pt;
			margin-top: 1.5pt;
			padding-left: 10pt;
			font-size: 9pt;
			line-height: 1.38;
		}

		.project {
			font-size: 9pt;
			line-height: 1.38;
		}
	}
</style>

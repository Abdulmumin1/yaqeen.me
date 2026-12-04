<!--
	Where I have worked, newest first: the years hang in the margin, like a
	post's date, then the role, the place and a line on what I did there.
	The roles come from $lib/data/experience.js, which the résumé reads too.
-->
<script>
	import { workExperience } from '#lib/data/experience.js';

	const external = { target: '_blank', rel: 'noopener noreferrer' };
</script>

<section aria-labelledby="experience-title">
	<h2 id="experience-title" class="section-heading">Experience</h2>

	<div class="row-list">
		{#each workExperience as job, place (job.id)}
			<div class="hang-row">
				<div class="hang-meta">{job.years}</div>
				<div class="role">
					<!-- data-perch: a butterfly on the page may sit at the end of the list, where it began. -->
					<h3 class="type-list" data-perch={place === workExperience.length - 1 ? '' : undefined}>
						{job.role},
						{#if job.href}
							<a class="link" href={job.href} {...external}>{job.place}</a>
						{:else}
							{job.place}
						{/if}
					</h3>
					<p class="type-ui">
						{#each job.line as part, index (index)}
							{#if typeof part === 'string'}
								{part}
							{:else}
								<a class="link" href={part.href} {...external}>{part.text}</a>
							{/if}
						{/each}
					</p>
				</div>
			</div>
		{/each}
	</div>
</section>

<style>
	.role {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	h3 {
		margin: 0;
		color: var(--color-text-main);
		font-weight: 400;
	}

	p {
		margin: 0;
		color: var(--color-text-muted);
		text-wrap: pretty;
	}
</style>

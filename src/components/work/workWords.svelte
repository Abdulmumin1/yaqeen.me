<!--
	The things on /work said in words, shared by the chapters and the board:
	what I do, where to reach me, and the open source.
-->
<script module>
	import { resolve } from '$app/paths';

	export { intro, reach, openSource };

	const external = { target: '_blank', rel: 'noopener noreferrer' };
	const email = 'abdulmuminyqn@gmail.com';
</script>

{#snippet intro()}
	I’m a product engineer. I build infrastructure for AI agents and the products on top of it, and I
	design what I build. I’m the founding engineer at
	<a class="link" href="https://thirdpen.app" {...external}>Thirdpen</a>
	and a co-founder of
	<a class="link" href="https://owostack.com" {...external}>Owostack</a>, after four years at
	<a class="link" href="https://cloudplexo.com" {...external}>CloudPlexo</a>.
{/snippet}

{#snippet reach()}
	Email me at
	<a class="link" href={`mailto:${email}`}>{email}</a>, or see my
	<a class="link" href={resolve('/resume')}>résumé</a>,
	<a class="link" href="https://github.com/Abdulmumin1" {...external}>GitHub</a>
	and
	<a class="link" href="https://linkedin.com/in/abdulmuminyqn" {...external}>LinkedIn</a>.
{/snippet}

{#snippet openSource()}
	I contribute to open source when I can. So far that has been
	<a class="link" href="https://github.com/sveltejs/svelte" {...external}>Svelte</a>,
	<a class="link" href="https://github.com/pydantic/pydantic" {...external}>Pydantic</a>,
	<a class="link" href="https://github.com/huntabyte/shadcn-svelte" {...external}>shadcn-svelte</a>,
	<a class="link" href="https://github.com/hookdeck/outpost" {...external}>Outpost</a>
	and
	<a class="link" href="https://github.com/flet-dev/flet" {...external}>Flet</a>.
{/snippet}

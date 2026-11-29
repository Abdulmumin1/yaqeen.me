/* Where I have worked, newest first. /work and /resume both read this list,
   so the two cannot disagree. It follows LinkedIn: when a role, a title or a
   date changes there, change it here, then print /resume to a new PDF.

   An entry:

   {
     id:     'owostack',
     role:   'Co-founder',
     place:  'Owostack',
     href:   'https://owostack.com',        optional
     years:  '2026 – now',                  what hangs in the margin
     dates:  'Jun 2026 – Present',          to the month, for the résumé
     terms:  'Full-time · Rwanda, remote',  optional, for the résumé
     line:   ['Words, ', { text: 'a link', href }, ' and more words.'],
                                            one line for /work
     points: ['A bullet for the résumé.'],
     only:   'resume'                       optional: leave it off /work
   } */

const cloudplexo = 'https://cloudplexo.com';

export const experience = [
	{
		id: 'owostack',
		role: 'Co-founder',
		place: 'Owostack',
		href: 'https://owostack.com',
		years: '2026 – now',
		dates: 'Jun 2026 – Present',
		terms: 'Full-time · Rwanda, remote',
		line: [
			'A billing engine for AI products: plans, usage, credits and payments. I took it from an idea to production with early design partners.'
		],
		points: [
			'Took a usage-based billing platform from concept to production with early design partners.',
			'Built subscriptions, usage metering, credit pricing, feature gates and provider-agnostic payments.'
		]
	},
	{
		id: 'thirdpen',
		role: 'Founding engineer',
		place: 'Thirdpen',
		href: 'https://thirdpen.app',
		years: '2025 – now',
		dates: 'Sep 2025 – Present',
		terms: 'Full-time · Kigali, Rwanda, hybrid',
		line: [
			'An AI agent for teams, made for long-running work. I build the product, put it into nine languages, and make its launch films.'
		],
		points: [
			'Founding engineer on Thirdpen, an AI agent platform for teams and long-running work.',
			'Shipped the product in nine languages, including right-to-left Arabic, and made its launch films in code.'
		]
	},
	{
		id: 'cloudplexo-product',
		role: 'Product engineer',
		place: 'CloudPlexo',
		href: cloudplexo,
		years: '2023 – 2025',
		dates: 'Apr 2023 – Aug 2025',
		terms: 'Full-time · Lagos, Nigeria, hybrid',
		line: [
			'Led a team of 3 across its cloud and AI products: ',
			{ text: 'AgentSpec.ai', href: 'https://agentspec.ai' },
			', ',
			{ text: 'Wendu.io', href: 'https://wendu.io' },
			' and ',
			{ text: 'Checkitme.com', href: 'https://checkitme.com' },
			'. AgentSpec is an agent platform for enterprises, with more than 200 OAuth integrations.'
		],
		points: [
			'Led a team of 3 across CloudPlexo’s cloud and AI products: AgentSpec, Wendu and Checkitme.',
			'Led engineering on AgentSpec, an enterprise AI agent platform with 200+ OAuth integrations across Slack, GitHub, Salesforce, Jira and other business tools.',
			'Owned feature delivery across backend services, developer APIs and integration tooling.',
			'Wrote the API specs and developer docs that let customers set up integrations themselves.'
		]
	},
	{
		id: 'cloudplexo-devops',
		role: 'DevOps engineer',
		place: 'CloudPlexo',
		years: '2021 – 2023',
		dates: 'Aug 2021 – Mar 2023',
		terms: 'Full-time · Lagos, Nigeria, hybrid',
		line: [
			'Joined as an intern, then built and ran the Python and AWS infrastructure under its cloud management products.'
		],
		points: [
			'Built and ran Python and AWS infrastructure (Lambda, EC2, S3, IAM) for its cloud management products.',
			'Worked with enterprise customers to ship services and resolve production and deployment failures.'
		]
	},
	{
		id: 'writing',
		role: 'Technical writer',
		place: 'Freelance',
		years: '2021 – 2023',
		dates: '2021 – 2023',
		line: ['Wrote tutorials and technical articles for developers, as a freelancer.'],
		points: ['Wrote tutorials and technical articles for developers, on a freelance basis.']
	},
	{
		id: 'youtube',
		role: 'Programming tutorials',
		place: 'YouTube',
		href: 'https://youtube.com/@abdulmuminyqn',
		years: '2021 – 2022',
		dates: '2021 – 2022',
		line: ['48 videos that build a project from start to finish, for beginners and up.'],
		points: ['Made 48 project tutorials on programming, for beginner and intermediate developers.']
	},
	{
		id: 'cloudplexo-intern',
		only: 'resume',
		role: 'Solutions architect intern',
		place: 'CloudPlexo',
		years: '2021',
		dates: 'May – Jul 2021',
		terms: 'Internship · London, remote',
		points: ['Supported cloud solution design and implementation, in Python and on AWS.']
	},
	{
		id: 'gdsc',
		role: 'Campus tech lead',
		place: 'GDSC Kano',
		years: '2020 – 2021',
		dates: 'Mar 2020 – Feb 2021',
		terms: 'Kano, Nigeria',
		line: [
			'Ran workshops, bootcamps and hackathons on cloud architecture and API design for more than 300 students.'
		],
		points: [
			'Ran workshops, bootcamps and hackathons on cloud architecture and API design for 300+ students.'
		]
	}
];

/** The roles /work lists: all but the ones kept for the résumé. */
export const workExperience = experience.filter((job) => job.only !== 'resume');

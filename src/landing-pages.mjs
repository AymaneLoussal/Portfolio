// Facts here come from the CV and the portfolio. Do not add clubs, clients or results that are not confirmed.
export const site = 'https://aymaneloussal.vercel.app';
const threads = 'https://www.threads.com/@eeymee_en';
export const person = {
  '@type': 'Person',
  '@id': site + '/#person',
  name: 'Aymane Loussal',
  alternateName: 'Ayman Loussal',
  jobTitle: 'Full-Stack JavaScript Developer',
  description: 'Full-stack JavaScript developer, model, footballer and parkour practitioner based in Safi, Morocco.',
  url: site + '/',
  image: site + '/assets/modeling-02.jpg',
  address: {'@type': 'PostalAddress', addressLocality: 'Safi', addressCountry: 'MA'},
  affiliation: {'@type': 'EducationalOrganization', name: 'YouCode (UM6P)', address: 'Safi, Morocco'},
  memberOf: {'@type': 'SportsTeam', name: 'Difaa Safi', sport: 'Football'},
  knowsLanguage: ['ar', 'en', 'fr'],
  knowsAbout: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'Express.js', 'Laravel', 'MongoDB', 'Docker', 'Modeling', 'Football', 'Parkour'],
  sameAs: ['https://www.linkedin.com/in/aymane-loussal/', 'https://github.com/aymaneloussal', 'https://www.instagram.com/eeymee_en/', threads],
};
const instagram = '<a href="https://www.instagram.com/eeymee_en/" rel="noopener">@eeymee_en on Instagram</a>';

export const pages = [
  {
    slug: 'developer-safi', world: 'development', link: 'Developer in Safi',
    title: 'Full-Stack Developer in Safi, Morocco | Aymane Loussal',
    description: 'Aymane Loussal is a full-stack JavaScript developer in Safi, Morocco. React, Node.js, Express, Laravel and MongoDB projects, plus CV and contact.',
    h1: 'Full-stack developer <em>in Safi.</em>',
    lead: 'I’m Aymane Loussal, a full-stack JavaScript developer based in Safi, Morocco. I build web applications and REST APIs, and I’m open to junior full-stack roles and internships.',
    image: {src: 'assets/modeling-02.jpg', alt: 'Aymane Loussal, full-stack developer in Safi, in a black blazer', width: 341, height: 512},
    og: 'assets/og-dev.jpg', subject: 'Development', cta: 'Discuss a project or role',
    extra: '<a class="text-link" href="/assets/cv/cv-en.pdf">Read my CV (PDF)</a>',
    facts: [['BASED IN', 'Safi, Morocco'], ['TRAINING', 'YouCode (UM6P), 2025–2027'], ['MAIN STACK', 'JavaScript, React, Node.js, Express.js, MongoDB'], ['ALSO', 'TypeScript, Next.js, Nest.js, Laravel, PostgreSQL, Docker'], ['LANGUAGES', 'Arabic, English, French']],
    sections: [
      ['What I build', '<p>Most of my work sits between the interface and the data behind it: a React front end, an API in Node.js and Express.js or Laravel, and a MongoDB or PostgreSQL database. I organise back-end code into routes, controllers, services and repositories, secure it with JWT and package it with Docker.</p>'],
      ['Selected projects', `<ul><li><strong>ToolShare</strong>: a REST API and React interface for booking and lending industrial equipment. <a href="https://toolshare-app-rho.vercel.app" rel="noopener">See the ToolShare demo</a>.</li><li><strong>FTMBALL</strong>: a Laravel application for football teams, with invitations, match scheduling, formations and chat. <a href="https://ftmball-git-oi.dockhosting.cloud" rel="noopener">See the FTMBALL demo</a>.</li><li><strong>FactoryFlow</strong>: manufacturing orders, raw materials and stock movements.</li><li><strong>FactoryPulse</strong>: a React dashboard for monitoring machines on a factory floor.</li><li><strong>LinkUp</strong>: a Laravel social application. <a href="https://github.com/AymaneLoussal/linkup" rel="noopener">Read the LinkUp code</a>.</li></ul>`],
      ['Experience in Safi and beyond', '<p>I study full-stack web development at YouCode in Safi. From June to August 2026 I was a full-stack intern at EPS Education, where I worked on a platform for study-abroad services with Laravel 11 and PostgreSQL: destinations, visa guides, a blog and appointment booking.</p>'],
    ],
    fr: ['Développeur web à Safi', 'Je suis Aymane Loussal, développeur full-stack JavaScript à Safi, au Maroc. Je crée des applications web et des API REST avec React, Node.js, Express.js, Laravel et MongoDB. Je suis ouvert aux postes juniors et aux stages.'],
  },
  {
    slug: 'model-safi', world: 'modeling', link: 'Model in Safi',
    title: 'Model in Safi, Morocco | Aymane Loussal',
    description: 'Aymane Loussal is a male model in Safi, Morocco, available for photographers, brands and creative collaborations. See selected portraits and get in touch.',
    h1: 'Model <em>in Safi.</em>',
    lead: 'I’m Aymane Loussal, a model based in Safi, Morocco. I work on portraits and editorial images, and I’m open to photographers, brands and creative collaborations.',
    image: {src: 'assets/modeling-01.jpg', alt: 'Model Aymane Loussal holding an open book lit by flames in an amber portrait', width: 403, height: 512},
    og: 'assets/modeling-02.jpg', subject: 'Modeling collaboration', cta: 'Propose a shoot',
    extra: '<a class="text-link" href="https://www.instagram.com/eeymee_en/" rel="noopener">See @eeymee_en</a>',
    facts: [['BASED IN', 'Safi, Morocco'], ['WORK', 'Portrait and editorial'], ['OPEN TO', 'Photographers, brands, creative collaborations'], ['INSTAGRAM', '@eeymee_en'], ['LANGUAGES', 'Arabic, English, French']],
    sections: [
      ['Selected portraits', `<p>These images move between studio monochrome, warm interior light and the Atlantic shoreline.</p><div class="landing-gallery">
        {{img:assets/modeling-02.jpg|Aymane Loussal in a black blazer against a gray studio background|341|512|Quiet confidence}}
        {{img:assets/modeling-beach.jpeg|Aymane Loussal in black clothing, mid-jump above the beach|768|1152|Another character}}
        {{img:assets/modeling-03.jpg|Aymane Loussal reading beside an old television in warm amber light|512|336|The midnight reading}}
        {{img:assets/modeling-04.jpg|Aymane Loussal leaning beside a vintage television in a softly lit room|512|315|Off the air}}</div>`],
      ['Stillness and movement', '<p>Modeling is another way I create: a gesture, a silhouette, a story that needs no explanation. I also play football and practise parkour, so movement and jumps are part of what I can bring to a frame, as well as stillness.</p>'],
      ['Working together in Safi', `<p>If you are planning a shoot in Safi, send me the concept, the date and a few reference images. You can write by email or message ${instagram}.</p>`],
    ],
    fr: ['Mannequin homme à Safi', 'Je suis Aymane Loussal, mannequin à Safi, au Maroc. Je réalise des portraits et des images éditoriales, et je suis ouvert aux projets avec des photographes, des marques et des créatifs.'],
  },
  {
    slug: 'footballer-safi', world: 'football', link: 'Footballer in Safi',
    title: 'Footballer in Safi, Morocco | Aymane Loussal, Difaa Safi',
    description: 'Aymane Loussal is a footballer in Safi, Morocco. He plays as a winger and midfielder for Difaa Safi. Player profile, positions and contact.',
    h1: 'Footballer <em>in Safi.</em>',
    lead: 'I’m Aymane Loussal, a footballer from Safi, Morocco. I play for Difaa Safi as a winger and midfielder.',
    image: {src: 'assets/NPQY0942.JPG', alt: 'Footballer Aymane Loussal on the pitch in his yellow and blue Difaa Safi kit', width: 3024, height: 4032},
    og: 'assets/responsive/npqy0942-1200.webp', subject: 'Football opportunity', cta: 'Football inquiries',
    extra: '<a class="text-link" href="/#football">Explore my positions</a>',
    facts: [['PLAYER', 'Aymane Loussal'], ['TEAM', 'Difaa Safi'], ['POSITIONS', 'Winger, midfielder'], ['BASED IN', 'Safi, Morocco'], ['LANGUAGES', 'Arabic, English, French']],
    sections: [
      ['How I play', '<p>As a winger, I look for the wide channels: creating width, carrying the ball forward and supporting attacks from either flank. In midfield the job changes. I have to read the game earlier, find space between players and keep the team connected.</p>'],
      ['What football gives me', '<p>Football brings together the things I value: discipline, creativity, teamwork and the willingness to keep improving. Commitment is a daily practice, and on the pitch it becomes a way of playing.</p>'],
      ['Where football meets code', '<p>I’m also a <a href="/developer-safi">full-stack developer in Safi</a>. I combined the two in FTMBALL, a web application where coaches and players organise teams, invitations, matches, training sessions and formations. <a href="https://ftmball-git-oi.dockhosting.cloud" rel="noopener">See the FTMBALL demo</a>.</p>'],
    ],
    fr: ['Footballeur à Safi', 'Je suis Aymane Loussal, footballeur à Safi, au Maroc. Je joue au Difaa Safi comme ailier et milieu de terrain.'],
  },
  {
    slug: 'parkour-safi', world: 'home', link: 'Parkour in Safi',
    title: 'Parkour in Safi, Morocco | Aymane Loussal',
    description: 'Aymane Loussal practises parkour in Safi, Morocco, on the sea walls and sand of the Atlantic coast. Photo, approach and contact.',
    h1: 'Parkour <em>in Safi.</em>',
    lead: 'I’m Aymane Loussal, and I practise parkour in Safi, Morocco. The Atlantic coast is my training ground: sea walls, sand and open space.',
    image: {src: 'assets/modeling-beach.jpeg', alt: 'Aymane Loussal in mid-air above the beach during a parkour jump in Safi, Morocco', width: 768, height: 1152},
    og: 'assets/modeling-beach.jpeg', subject: 'Parkour', cta: 'Train or shoot together',
    extra: '<a class="text-link" href="https://www.instagram.com/eeymee_en/" rel="noopener">See @eeymee_en</a>',
    facts: [['NAME', 'Aymane Loussal'], ['DISCIPLINE', 'Parkour'], ['WHERE', 'Safi, Morocco'], ['TERRAIN', 'Sea walls and beach'], ['INSTAGRAM', '@eeymee_en']],
    sections: [
      ['Movement on the coast', '<p>Safi gives you two very different surfaces side by side. Sand is forgiving, so it suits jumps and rotations. Sea walls ask for precision: distance, foot placement and a calm landing matter more than height.</p>'],
      ['Precision over hesitation', '<p>Parkour changes how I look at obstacles. There is room to pause, study the route and try a different approach. It is a practice of creativity and control, an ongoing conversation between where you are and where you could go.</p>'],
      ['Beyond the jump', '<p>That body awareness follows me elsewhere. It helps when I play as a <a href="/footballer-safi">footballer in Safi</a>, and it gives photographers something to work with when I <a href="/model-safi">model</a>.</p>'],
      ['If you are starting out', '<p>Begin low, on a surface you have checked, and repeat small jumps until the landing is quiet. Stay off wet walls, and train with someone who has more experience than you.</p>'],
    ],
    fr: ['Parkour à Safi', 'Je suis Aymane Loussal et je pratique le parkour à Safi, au Maroc. Je m’entraîne au bord de l’Atlantique, entre les murs du front de mer et la plage.'],
  },
];

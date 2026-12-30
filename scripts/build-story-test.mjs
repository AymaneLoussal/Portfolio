// Test page: the site with the live scroll story in place of the entrance film. Not linked from anywhere.
import {readFile,writeFile} from 'node:fs/promises';
let h=await readFile('index.html','utf8');
const a=h.indexOf('<div class="intro"'),m='<script src="src/intro.js"></script>',b=h.indexOf(m)+m.length;
const story=`<section id="story" aria-label="Aymane as a brick character: scroll to move him, drag to turn him"><div class="story-stage" tabindex="0" role="img" aria-label="Brick character of Aymane. Use the left and right arrow keys to turn him."><canvas></canvas><p class="story-name" aria-hidden="true"><span>AYMANE</span><span>LOUSSAL</span></p><p class="story-label" data-from="112" data-to="205">Model.</p><p class="story-label" data-from="222" data-to="495">Footballer.</p><p class="story-label" data-from="514" data-to="890">Developer.</p><p class="story-hint">Scroll to move him<br>Drag to turn him</p><button class="story-skip" type="button">Skip intro ↓</button><div class="story-end"></div></div></section>`;
h=h.slice(0,a)+story+h.slice(b);
h=h.replace('</head>','<meta name="robots" content="noindex"><link rel="stylesheet" href="src/story.css"></head>').replace(/(<script defer src="src\/sculpture\.js"><\/script>)/,'$1<script defer src="src/story.js"></script>');
if(!h.includes('src/story.js'))throw new Error('story script missing');
await writeFile('scroll-test.html',h);console.log('Built scroll-test.html');

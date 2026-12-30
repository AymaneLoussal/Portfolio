// Which technologies each project uses, read from the dependencies of its repository.
const projects = {
  ToolShare:['JavaScript','React','Tailwind CSS','Node.js','Express','MongoDB','Docker'],
  FTMBALL:['PHP','Laravel','Tailwind CSS','SQLite','Docker'],
  LinkUp:['PHP','Laravel','Tailwind CSS','SQLite'],
  FactoryPulse:['JavaScript','React','Playwright'],
  FactoryFlow:['JavaScript','React','Node.js','Express','MongoDB','Docker'],
  GeoAssist:['JavaScript','React','Tailwind CSS','Node.js','Express','MongoDB'],
  CodeBlueprint:['React','Next.js','Tailwind CSS'],
  MachineCare:['JavaScript','Node.js','Express','MongoDB','Docker'],
  AETHERION:['JavaScript','HTML','CSS'],
  'Smart Wallet':['PHP','PostgreSQL','MySQL'],
  'students-api':['Node.js','NestJS'],
  'EPS Education':['PHP','Laravel','PostgreSQL'],
  'This portfolio':['JavaScript','HTML','CSS','Three.js','Playwright']
};
// Buttons under the city; the others only count towards the height of a building.
const featured = ['ToolShare','FTMBALL','LinkUp','FactoryPulse','FactoryFlow','AETHERION','CodeBlueprint','EPS Education','This portfolio'];
const groups = [
  ['Front-end','FactoryPulse uses React to filter machines and track their availability.', ['JavaScript','React','Next.js','HTML','CSS','Tailwind CSS','Three.js'], 'Machine search · Status filters'],
  ['Back-end','Laravel handles posts, uploads and access checks in LinkUp.', ['Laravel','PHP','Node.js','Express','NestJS'], 'Controllers · Eloquent models'],
  ['Databases','SQLite stores team, membership and scheduling data for FTMBALL.', ['MongoDB','PostgreSQL','MySQL','SQLite'], 'Team memberships · Match records'],
  ['Tools & workflow','Git and GitHub support version control and source review.', ['Git','GitHub','Docker','Figma','Playwright'], 'CI/CD · Repository history · Source review']
];
const used = {};
for (const [project,list] of Object.entries(projects)) for (const name of [...list,'Git','GitHub']) (used[name] ||= []).push(project);
const usage = name => !used[name] ? '' : used[name].length > 9 ? 'Every project' : used[name].join(' · ');
const city = JSON.stringify({zones:groups.map(([name,,tech])=>({name,tech})),used}).replaceAll('&','&amp;').replaceAll("'",'&#39;');
export const toolkit = `<section class="toolkit" aria-labelledby="tech-title"><header><span class="mono">TOOLS OF THE TRADE</span><h3 id="tech-title">Tech stack<span>.</span></h3><p>The tools behind my applications, from the first interface to the browser checks.</p></header><div class="tech-browser"><div class="tech-tabs" role="tablist" aria-label="Technology categories">${groups.map(([title],i)=>`<button role="tab" id="tech-tab-${i}" aria-controls="tech-panel-${i}" aria-selected="${i===0}" tabindex="${i===0?0:-1}">${title}</button>`).join('')}</div>${groups.map(([title,description,logos,skills],i)=>`<div class="tech-panel" role="tabpanel" id="tech-panel-${i}" aria-labelledby="tech-tab-${i}" tabindex="0" ${i?'hidden':''}><small class="mono">${logos.length} technologies</small><h4>${title}</h4><p>${description}</p><ul>${logos.map(name=>`<li><img alt="" width="36" height="36" src="assets/tech/${name.toLowerCase().replaceAll(' ','')}.svg">${name}${usage(name) ? `<small class="tech-use">${usage(name)}</small>` : ''}</li>`).join('')}</ul><p><b>Also</b> ${skills}</p></div>`).join('')}</div><div class="tech-stage" data-city='${city}' hidden><canvas aria-hidden="true"></canvas><p class="city-info" aria-live="polite"></p></div><div class="city-projects" role="group" aria-label="Light up a project"><button type="button" data-project="" aria-pressed="true">Whole city</button>${featured.map(name=>`<button type="button" data-project="${name}" aria-pressed="false">${name}</button>`).join('')}</div></section>`;

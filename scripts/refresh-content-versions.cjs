#!/usr/bin/env node
'use strict';
// Refresh local canonical JavaScript and reviewed Ask stylesheet references, leaving optimized delivery
// hashes to the existing renderer build. Include nested tracked public HTML.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const names=['data.js','extra-data.js','v2-data.js','v2-app.js','script.js','profile-professional.js','research-intelligence.js','ask-razu-ui.js','ask-languages.js','ask-public-core.js','ask-razu-ui.css','floating-ask.js','floating-ask.css'];
const versions=Object.fromEntries(names.map(name=>[name,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,name))).digest('hex').slice(0,12)]));
const pattern=/((?:src|href)=["'](?:\.\.\/)*((?:(?:data|extra-data|v2-data|v2-app|script|profile-professional|research-intelligence|ask-razu-ui|ask-languages|ask-public-core|floating-ask)\.js|(?:ask-razu-ui|floating-ask)\.css)))(?:\?v=[^"']*)?(["'])/g;
const files=execFileSync('git',['ls-files','-z','--','*.html'],{cwd:root,encoding:'utf8'}).split('\0').filter(name=>name&&!/^(?:quality-artifacts|documents)\//.test(name));
const listOnly=process.argv.includes('--list');
let count=0;
for(const name of files){
 const file=path.join(root,name),before=fs.readFileSync(file,'utf8');
 pattern.lastIndex=0;
 if(!pattern.test(before)&&!before.includes('owner-emphasis.js?v=')&&!before.includes('portfolio-controls.js?v='))continue;
 if(listOnly){process.stdout.write(name+'\0');continue;}
 let after=before.replace(pattern,(_,prefix,asset,quote)=>prefix+'?v='+versions[asset]+quote).replace(/owner-emphasis\.js\?v=(?:20261105-owner-citations1|20261214-global-controls1)/g,'owner-emphasis.js?v=20261214-global-controls3').replace(/(portfolio-controls\.(?:js|css)\?v=)20261214-global-controls[12]/g,(_,prefix)=>prefix+'20261214-global-controls3');
 // Static assistant routes have an explicit, deterministic control entry point.
 if(!name.includes('/')&&after.includes('id="floatingAskLaunch"')){
  const controlStyle='<link rel="stylesheet" href="portfolio-controls.css?v=20261214-global-controls3">';
  const controlScript='<script src="portfolio-controls.js?v=20261214-global-controls3" defer></script>';
  if(!after.includes('href="portfolio-controls.css?'))after=after.replace('</head>',controlStyle+'</head>');
  if(!after.includes('src="portfolio-controls.js?'))after=after.replace('</body>',controlScript+'</body>');
 }
 if(after!==before){fs.writeFileSync(file,after);count++;}
}
if(!listOnly)console.log('Refreshed canonical asset versions in '+count+' HTML consumers.');

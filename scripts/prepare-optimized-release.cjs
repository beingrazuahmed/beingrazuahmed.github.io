#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),write=(p,s)=>fs.writeFileSync(path.join(root,p),s),hash=p=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex');
if(process.env.PORTFOLIO_RELEASE_CANDIDATE!=='1')throw Error('Explicit candidate build required');
const home='index.html';
let html=read(home);
for(const re of [/<script src="knowledge-project-library\.js\?[^"]+" defer><\/script>/g,/<script src="knowledge-hub\.js\?[^"]+" defer><\/script>/g,/<link rel="stylesheet" href="knowledge-hub\.css\?[^"]+" media="print" onload="this\.media='all'"><noscript><link rel="stylesheet" href="knowledge-hub\.css\?[^"]+"><\/noscript>/g])html=html.replace(re,'');
if(/(?:src|href)="knowledge-(?:project-library\.js|hub\.(?:css|js))/.test(html))throw Error('Unexpected homepage knowledge asset');
write(home,html);
function pages(dir=''){
 return fs.readdirSync(path.join(root,dir),{withFileTypes:true}).flatMap(e=>{const p=path.join(dir,e.name);if(e.isDirectory())return ['.git','node_modules','assets','quality-artifacts','paired-quality-artifacts'].includes(e.name)?[]:pages(p);return e.isFile()&&p.endsWith('.html')?[p]:[];});
}
const rev=hash('v2.css').slice(0,12);
for(const p of pages()){const s=read(p),next=s.replace(/(href=["'](?:\.\.\/|\.\/)*v2\.css)(?:\?[^"']*)?(["'])/g,'$1?v='+rev+'$2');if(s!==next)write(p,next);}
const run=spawnSync(process.execPath,[path.join(__dirname,'optimization-experiment.cjs')],{cwd:root,stdio:'inherit',env:{...process.env,PORTFOLIO_OPTIMIZATION_EXPERIMENT:'1',PORTFOLIO_DEEP_PRUNE:'1'}});
if(run.status!==0)throw Error('Candidate generator failed');
const entries=JSON.parse(read('quality-artifacts/optimization-manifest.json'));
const sources=['v2-app.js','v2.css','v2-extra.css','scripts/optimization-experiment.cjs','scripts/prepare-optimized-release.cjs'];
const manifest={schema:1,tools:{esbuild:'0.25.5',terser:'5.39.0'},sources:Object.fromEntries(sources.map(p=>[p,hash(p)])),entries};
write('optimized-assets-manifest.json',JSON.stringify(manifest,null,2)+'\n');

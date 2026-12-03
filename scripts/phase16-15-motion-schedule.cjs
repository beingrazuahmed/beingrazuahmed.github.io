'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const runtime=fs.readFileSync('v2-app.js','utf8');
const match=runtime.match(/function frame\(t\)\{[\s\S]*?\n    \}\n    function refresh\(\)/);
assert(match,'Decorative canvas frame scheduler not found');
const source=match[0].replace(/\n    function refresh\(\)$/,'')+'\nframe';
function simulate(hz,visible=true,reduced=false){
 let draws=0,distance=0,requests=0;
 const context={visible,last:0,raf:0,still:()=>reduced,advance:step=>{distance+=step;},draw:()=>{draws++;},requestAnimationFrame:()=>++requests};
 const frame=vm.runInNewContext(source,context,{timeout:1000});
 for(let i=1;i<=hz*4;i++)frame(i*(1000/hz));
 return {draws,distance,requests};
}
const rates=[30,60,90,120,144],metrics=rates.map(rate=>({rate,...simulate(rate)})),ref=metrics.find(x=>x.rate===60);
for(const m of metrics){
 assert(m.draws<=126&&m.draws>0,'Decorative draw cap not preserved: '+JSON.stringify(m));
 assert(Math.abs(m.distance-ref.distance)/ref.distance<.03,'Motion speed differs across scheduled frame rates: '+JSON.stringify(m));
}
for(const rate of rates)for(const [visible,reduced] of [[false,false],[true,true]])assert.deepEqual(simulate(rate,visible,reduced),{draws:0,distance:0,requests:0});
console.log(JSON.stringify({test:'Synthetic cadence replay of production scheduler',metrics}));

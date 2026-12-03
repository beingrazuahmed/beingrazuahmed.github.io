(function(root){
'use strict';
const rho=.65,peak=1/(2*Math.PI*Math.sqrt(1-rho*rho));
function value(x,y){return peak*Math.exp(-(x*x-2*rho*x*y+y*y)/(2*(1-rho*rho)));}
function mesh(divisions=24){
 if(!Number.isInteger(divisions)||divisions<4||divisions>48)throw new RangeError('Grid divisions must be 4 to 48');
 const vertices=[],coord=i=>-3+6*i/divisions;
 const point=(x,y)=>vertices.push(x/3,y/3,value(x,y)/peak);
 for(let i=0;i<=divisions;i++)for(let j=0;j<divisions;j++){
  const a=coord(i),b=coord(j),c=coord(j+1);
  point(a,b);point(a,c);point(b,a);point(c,a);
 }
 return new Float32Array(vertices);
}
const api={rho,peak,value,mesh};
if(typeof module==='object'&&module.exports)module.exports=api;
else if(root)root.DensitySurface=api;
})(typeof window==='object'?window:null);

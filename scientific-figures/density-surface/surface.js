(() => {
'use strict';
const canvas=document.querySelector('#density-canvas'),panel=document.querySelector('#surface-panel'),open=document.querySelector('#open-surface'),status=document.querySelector('#surface-status'),angle=document.querySelector('#angle');
if(!canvas||!window.DensitySurface)return;
let draw=null,gl=null,degrees=35;
const fallback=message=>{
 const hadFocus=panel.contains(document.activeElement)||document.activeElement===open;
 panel.hidden=true;open.hidden=true;draw=null;status.textContent=message;
 if(hadFocus)document.querySelector('#contour-title').focus();
};
function create(){
 gl=canvas.getContext('webgl',{antialias:true,alpha:false});
 if(!gl)throw new Error('WebGL unavailable');
 const shader=(kind,src)=>{const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error('Shader compilation failed');return s;};
 const vs=shader(gl.VERTEX_SHADER,'attribute vec3 p;uniform vec2 rotation;varying float h;void main(){float x=p.x*rotation.x-p.y*rotation.y;float depth=p.x*rotation.y+p.y*rotation.x;gl_Position=vec4(x*.59,depth*.28+p.z*.98-.43,0.,1.);h=p.z;}');
 const fs=shader(gl.FRAGMENT_SHADER,'precision mediump float;varying float h;void main(){gl_FragColor=vec4(mix(vec3(.18,.34,.51),vec3(.03,.38,.29),h),1.);}');
 const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Program linking failed');
 gl.useProgram(program);
 const data=window.DensitySurface.mesh(),buffer=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
 const location=gl.getAttribLocation(program,'p'),rotation=gl.getUniformLocation(program,'rotation');
 gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,3,gl.FLOAT,false,0,0);
 draw=()=>{
  const a=degrees*Math.PI/180;gl.viewport(0,0,canvas.width,canvas.height);
  gl.clearColor(.96,.98,.99,1);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform2f(rotation,Math.cos(a),Math.sin(a));gl.drawArrays(gl.LINES,0,data.length/3);
  if(gl.getError()!==gl.NO_ERROR)throw new Error('Rendering failed');
  angle.textContent='Viewing angle: '+degrees+'°';
  canvas.dataset.angle=String(degrees);
 };
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback('The 3D view became unavailable. The contour plot and data table are still available.');});
if(new URLSearchParams(location.search).get('mode')==='2d'){
 status.textContent='2D view selected. The contour plot and data table are available below.';
 return;
}
open.hidden=false;
open.addEventListener('click',()=>{
 try{create();draw();panel.hidden=false;open.hidden=true;status.textContent='3D view ready. Use the rotation buttons, or use the contour plot and data table.';document.querySelector('#rotate-left').focus();}
 catch(e){fallback('3D rendering is unavailable in this browser. Use the contour plot and data table below.');}
});
function rotate(next){if(!draw)return;degrees=(next+360)%360;try{draw();}catch(e){fallback('3D rendering is unavailable. Use the contour plot and data table below.');}}
document.querySelector('#rotate-left').addEventListener('click',()=>rotate(degrees-15));
document.querySelector('#rotate-right').addEventListener('click',()=>rotate(degrees+15));
document.querySelector('#reset').addEventListener('click',()=>rotate(35));
})();

// CodePen JS pane · badger3000 header drift
// Same shader as design/shaders/badger-drift.glsl (pen.dev copy).
// Tokens: ink #141412, paper #FAFAF8, coral #E4572E (@badger3000/tokens).
const FRAG = `
precision mediump float;
uniform vec2 u_resolution;
uniform float u_time;
uniform vec3 u_ink;
uniform vec3 u_paper;
uniform vec3 u_coral;
uniform float u_drift;
uniform float u_levels;
uniform float u_snow;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.0;float a=0.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+vec2(1.7,9.2);a*=0.5;}return v;}
void main(){
 vec2 p=gl_FragCoord.xy/u_resolution;
 vec2 q=vec2(p.x*u_resolution.x/u_resolution.y,p.y);
 float t=u_time*u_drift;
 float warp=fbm(q*2.0+vec2(t,-t*0.5));
 float n=fbm(q*3.0+warp*1.2+vec2(t*0.6,-t*0.3));
 float f=fract(n*u_levels);
 float line=smoothstep(0.0,0.05,f)*smoothstep(0.11,0.05,f);
 float k=floor(n*u_levels);
 float coralMask=1.0-step(0.5,abs(k-2.0));
 vec3 col=u_ink;
 col=mix(col,u_paper,line*0.16);
 col=mix(col,u_coral,line*coralMask*0.55);
 vec2 g=q*vec2(60.0,34.0)+vec2(0.0,u_time*0.6);
 vec2 cell=floor(g);
 float h=hash(cell);
 vec2 off=vec2(hash(cell+1.3),hash(cell+2.7))-0.5;
 float d=length(fract(g)-0.5-off*0.6);
 float speck=smoothstep(0.09,0.02,d)*step(0.78,h);
 col=mix(col,u_paper,speck*0.35*u_snow);
 col*=mix(0.72,1.0,smoothstep(0.0,0.55,p.x));
 col+=(hash(gl_FragCoord.xy)-0.5)*0.02;
 gl_FragColor=vec4(col,1.0);
}`;
const VERT = `
attribute vec2 a_pos;
void main(){ gl_Position = vec4(a_pos, 0.0, 1.0); }`;

const canvas = document.getElementById('drift');
const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
if (!gl) { document.body.style.background = '#141412'; throw new Error('WebGL unavailable'); }

function shader(type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}
const prog = gl.createProgram();
gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
gl.linkProgram(prog);
if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
gl.useProgram(prog);

const buf = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, buf);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
const loc = gl.getAttribLocation(prog, 'a_pos');
gl.enableVertexAttribArray(loc);
gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

const U = {};
for (const n of ['u_resolution', 'u_time', 'u_ink', 'u_paper', 'u_coral', 'u_drift', 'u_levels', 'u_snow'])
  U[n] = gl.getUniformLocation(prog, n);
const hex = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
gl.uniform3fv(U.u_ink, hex('#141412'));
gl.uniform3fv(U.u_paper, hex('#FAFAF8'));
gl.uniform3fv(U.u_coral, hex('#E4572E'));
gl.uniform1f(U.u_drift, 0.03);
gl.uniform1f(U.u_levels, 7.0);
gl.uniform1f(U.u_snow, 0.5);

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(canvas.clientWidth * dpr);
  canvas.height = Math.round(canvas.clientHeight * dpr);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.uniform2f(U.u_resolution, canvas.width, canvas.height);
  // Resizing clears the canvas; redraw so a paused or reduced-motion still survives.
  draw(performance.now());
}

// Respect reduced motion: render one still frame; also pause in hidden tabs.
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let start = performance.now(), raf = 0;
function draw(now) {
  gl.uniform1f(U.u_time, (now - start) / 1000);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
function frame(now) {
  draw(now);
  if (!reduced && !document.hidden) raf = requestAnimationFrame(frame);
}
window.addEventListener('resize', resize);
resize();
document.addEventListener('visibilitychange', () => {
  cancelAnimationFrame(raf);
  if (!document.hidden && !reduced) { start = performance.now() - 1000; raf = requestAnimationFrame(frame); }
});
raf = requestAnimationFrame(frame);

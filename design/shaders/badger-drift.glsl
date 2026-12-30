/** @resolution */
uniform vec2 u_resolution;
/** @time */
uniform float u_time;
/** @label Ground @color @default #141412 */
uniform vec3 u_ink;
/** @label Line @color @default #FAFAF8 */
uniform vec3 u_paper;
/** @label Trail @color @default #E4572E */
uniform vec3 u_coral;
/** @label Drift @range 0,0.2 @default 0.03 */
uniform float u_drift;
/** @label Contours @range 2,12 @default 7 */
uniform float u_levels;
/** @label Snow @range 0,1 @default 0.5 */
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
}
precision highp float;
/** @resolution */
uniform vec2 u_resolution;
/** @label Content */
uniform sampler2D u_content;
/**
 * @label Cell
 * @default 6
 * @range 3, 24
 */
uniform float u_cell;
/** @label Paper @color @default #F4F3EF */
uniform vec3 u_p;
/** @label Ink @color @default #1A1A18 */
uniform vec3 u_k;
/** @label Coral @color @default #E4572E */
uniform vec3 u_r;
/** @label Green @color @default #1C7C59 */
uniform vec3 u_g;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
  vec2 c=floor(gl_FragCoord.xy/u_cell);
  vec2 f=fract(gl_FragCoord.xy/u_cell);
  vec4 s=texture2D(u_content,(c+0.5)*u_cell/u_resolution);
  vec3 col=s.a>0.01?s.rgb/s.a:u_p;
  col=mix(u_p,col,s.a);
  float dp=distance(col,u_p),dk=distance(col,u_k),dr=distance(col,u_r),dg=distance(col,u_g);
  vec3 q=u_p;float m=dp;
  if(dk<m){m=dk;q=u_k;} if(dr<m){m=dr;q=u_r;} if(dg<m){m=dg;q=u_g;}
  float warpTop=mod(c.x+c.y,2.0);
  float across=warpTop>0.5?f.x:f.y;
  float along=warpTop>0.5?f.y:f.x;
  float round_=0.78+0.22*sin(3.14159*across);
  float gap=smoothstep(0.0,0.09,across)*smoothstep(1.0,0.91,across);
  float fib=0.96+0.04*sin(along*40.0+h(c)*6.0);
  vec3 o=q*round_*fib;
  o=mix(o*0.62,o,gap);
  gl_FragColor=vec4(o,1.0);
}
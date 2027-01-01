precision mediump float;
/** @resolution */
uniform vec2 u_resolution;
/** @label Image */
uniform sampler2D u_image;
/** @label Cell @default 7 @range 3, 24 */
uniform float u_cell;
/** @label Ink A @color @default #FF4F2E */
uniform vec3 u_inkA;
/** @label Ink B @color @default #00865A */
uniform vec3 u_inkB;
/** @label Paper @color @default #FFFFFF */
uniform vec3 u_paper;
/** @label Offset @default 3 @range 0, 12 */
uniform float u_off;
float lum(vec2 p){vec4 c=texture2D(u_image,clamp(p/u_resolution,0.0,1.0));return mix(1.0,dot(c.rgb,vec3(0.299,0.587,0.114)),c.a);}
float sat(vec2 p){vec4 c=texture2D(u_image,clamp(p/u_resolution,0.0,1.0));return c.a*(c.r-max(c.g,c.b));}
float dots(vec2 p,float a,float v){float s=sin(a),co=cos(a);vec2 r=mat2(co,-s,s,co)*p;vec2 g=fract(r/u_cell)-0.5;vec2 cc=(floor(r/u_cell)+0.5)*u_cell;float rad=sqrt(clamp(v,0.0,1.0))*0.62;return 1.0-smoothstep(rad-0.08,rad+0.02,length(g));}
void main(){vec2 p=gl_FragCoord.xy;
float dA=clamp(sat(p)*1.8+ (1.0-lum(p))*0.35,0.0,1.0);
vec2 q=p+vec2(u_off,-u_off*0.6);
float dB=clamp((1.0-lum(q))*1.05-sat(q)*0.8,0.0,1.0);
float a=dots(p,0.26,dA);float b=dots(q,0.78,dB);
vec3 col=u_paper;col*=mix(vec3(1.0),u_inkA,a);col*=mix(vec3(1.0),u_inkB,b);
gl_FragColor=vec4(col,1.0);}
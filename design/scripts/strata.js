/**
 * @schema 2.28
 * @input surface: number = 92
 * @input faultX: number = 1060
 * @input throw: number = 22
 */
const W=pencil.width,H=pencil.height,S=pencil.input.surface,FX=pencil.input.faultX,T=pencil.input.throw;
const C="#1A1A18",R="#E4572E",G="#1C7C59",P="#F4F3EF";
const inks=[["#E7E1D3",null],[R+"CC",null],[P,"dots"],[G+"E6",null],[C,null],[R+"88","hatch"],[P,"lines"],[G,null],[R,null],[C+"E0","dots"],[G+"AA",null],[C,null]];
const n=inks.length,out=[];
const yb=(k,x)=>{if(k===0)return S+4*Math.sin(x/90);const t=k/n;let y=S+Math.pow(t,0.85)*(H-S+30);y+=(10+t*14)*Math.sin(x/(180+k*23)+k*1.7)+6*Math.sin(x/61+k);y+=x*(0.02-t*0.03);if(x>FX)y+=T*t*1.4;return y};
const step=8;
function line(k){const pts=[];for(let x=0;x<=W+step;x+=step){const xx=Math.min(x,W);if(Math.abs(xx-FX)<step&&x>0){pts.push([FX,yb(k,FX-0.01)]);pts.push([FX,yb(k,FX+0.01)])}pts.push([xx,yb(k,xx)])}return pts}
out.push({type:"rectangle",name:"Sky",x:0,y:0,width:W,height:S+20,fill:P});
out.push({type:"ellipse",name:"Sun",x:1380,y:S-46,width:92,height:92,startAngle:0,sweepAngle:180,fill:R});
for(let i=0;i<5;i++)out.push({type:"ellipse",name:"Sun Ring",x:1380-14*(i+1),y:S-46-14*(i+1),width:92+28*(i+1),height:92+28*(i+1),startAngle:0,sweepAngle:180,innerRadius:0.985,fill:C+"55"});
const mesa="M"+[[560,S],[600,S-34],[690,S-38],[716,S-14],[760,S-12],[790,S]].map(p=>p.join(" ")).join(" L")+"Z";
out.push({type:"path",name:"Mesa",x:560,y:S-38,width:230,height:38,geometry:mesa,viewBox:[560,S-38,230,38],fill:G});
out.push({type:"path",name:"Mesa Shade",x:600,y:S-38,width:60,height:38,geometry:"M0 4 L20 0 L60 38 L0 38Z",viewBox:[0,0,60,38],fill:C+"55"});
const pines=[90,108,124,420,436,880,896,910,1180,1196,1500,1518];
pines.forEach((px,i)=>{const h=22+((i*7)%3)*8;out.push({type:"polygon",name:"Pine",polygonCount:3,x:px,y:S-h+4,width:h*0.55,height:h,fill:i%4===1?R:C})});
for(let k=0;k<n;k++){const top=line(k),bot=line(k+1).reverse();const [fill,tex]=inks[k];
 const all=top.concat(bot);const g="M"+all.map(p=>p[0].toFixed(1)+" "+p[1].toFixed(1)).join(" L")+"Z";
 out.push({type:"path",name:"Stratum "+(k+1),x:0,y:0,width:W,height:H+80,geometry:g,viewBox:[0,0,W,H+80],fill:fill});
 const mid=top.map((p,i)=>[p[0],(p[1]+line(k+1)[i][1])/2]);
 if(tex==="lines"||tex==="hatch"){for(let j=1;j<4;j++){const f=j/4;const pl=top.map((p,i)=>[p[0],p[1]+(line(k+1)[i][1]-p[1])*f]);out.push({type:"path",name:"Bedding Line",x:0,y:0,width:W,height:H+80,geometry:"M"+pl.map(p=>p[0].toFixed(1)+" "+p[1].toFixed(1)).join(" L"),viewBox:[0,0,W,H+80],stroke:tex==="hatch"?C+"66":R+"AA",strokeWidth:tex==="hatch"?0.8:1.1})}}
 if(tex==="dots"){for(let d=0;d<170;d++){const x=Math.random()*W,t=Math.random();const y=yb(k,x)+(yb(k+1,x)-yb(k,x))*t;const s=1+Math.random()*2.2;out.push({type:"ellipse",name:"Grain",x:x,y:y,width:s,height:s,fill:k===9?P+"66":C+"88"})}}
}
for(let k=1;k<n;k++){out.push({type:"path",name:"Contact Line",x:0,y:0,width:W,height:H+80,geometry:"M"+line(k).map(p=>p[0].toFixed(1)+" "+p[1].toFixed(1)).join(" L"),viewBox:[0,0,W,H+80],stroke:C,strokeWidth:k%3===0?1.6:0.7})}
out.push({type:"path",name:"Fault",x:FX-14,y:S-10,width:28,height:H-S+10,geometry:"M14 0 L10 80 L18 160 L8 240 L16 320",viewBox:[0,0,28,320],stroke:R,strokeWidth:2.2,strokeDash:[7,5]});
for(let i=0;i<3;i++)out.push({type:"path",name:"Slip Arrow",x:FX+10,y:S+60+i*90,width:14,height:22,geometry:"M7 0 L7 18 M2 13 L7 20 L12 13",viewBox:[0,0,14,22],stroke:C,strokeWidth:1.4});
return out;
/**
 * @schema 2.28
 * @input cards: number = 7
 */
const W=pencil.width,H=pencil.height,N=pencil.input.cards,out=[];
const C="#1A1A18",R="#E4572E",G="#1C7C59",P="#F4F3EF",K="#E7E1D3";
const cw=82,ch=300,cols=6,rows=28;
for(let i=0;i<N;i++){
  const x=10+i*54,y=40+((i%2)?14:0)-i*3,rot=-4+i*1.2;
  out.push({type:"rectangle",name:"Card Shadow",x:x+5,y:y+6,width:cw,height:ch,cornerRadius:4,fill:C+"22",rotation:rot});
  out.push({type:"rectangle",name:"Punch Card",x:x,y:y,width:cw,height:ch,cornerRadius:4,fill:i%3===1?K:P,stroke:C,strokeWidth:1,rotation:rot});
  const a=-rot*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a);
  for(let r=0;r<rows;r++)for(let k=0;k<cols;k++){
    if(Math.random()<0.5)continue;
    const lx=10+k*11.5,ly=14+r*9.9;
    const px=x+lx*ca+ly*sa,py=y-lx*sa+ly*ca;
    out.push({type:"rectangle",name:"Hole",x:px,y:py,width:6,height:4,cornerRadius:1,fill:(r+i)%9===0?R:C,rotation:rot});
  }
  for(const ly of [6,ch-10]){const lx=cw/2-3;out.push({type:"ellipse",name:"Lace Hole",x:x+lx*ca+ly*sa,y:y-lx*sa+ly*ca,width:6,height:6,fill:G})}
}
return out;
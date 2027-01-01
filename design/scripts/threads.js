/**
 * @schema 2.28
 */
const W=pencil.width,H=pencil.height,out=[];
const C="#1A1A18",R="#E4572E",G="#1C7C59",P="#E9E4D8";
for(let y=3;y<390;y+=6){
  const col=y<18||y>366?R:(y<30||y>354?G:(Math.random()<0.12?[C,R,G][Math.floor(Math.random()*3)]:P));
  const sy=70+(y/390)*250, ex=W, sx=20;
  const g="M"+sx+" "+sy.toFixed(1)+" C"+(sx+90)+" "+sy.toFixed(1)+" "+(ex-110)+" "+y+" "+ex+" "+y;
  out.push({type:"path",name:"Weft Thread",x:0,y:0,width:W,height:H,geometry:g,viewBox:[0,0,W,H],stroke:col===P?"#BDB6A6":col,strokeWidth:col===P?1:1.6});
}
const rx=W-52;
out.push({type:"rectangle",name:"Reed Top Rail",x:rx-4,y:0,width:16,height:8,fill:C});
out.push({type:"rectangle",name:"Reed Bottom Rail",x:rx-4,y:382,width:16,height:8,fill:C});
for(let i=0;i<3;i++)out.push({type:"rectangle",name:"Reed Bar",x:rx+i*4,y:8,width:1.5,height:374,fill:C});
const sg="M0 18 C20 4 60 0 90 0 L150 0 C180 0 220 4 240 18 C220 32 180 36 150 36 L90 36 C60 36 20 32 0 18Z";
out.push({type:"path",name:"Shuttle",x:44,y:176,width:112,height:24,geometry:sg,viewBox:[0,0,240,36],fill:R,stroke:C,strokeWidth:1.4});
out.push({type:"rectangle",name:"Shuttle Bobbin",x:76,y:183,width:48,height:10,cornerRadius:5,fill:G,stroke:C,strokeWidth:1});
return out;
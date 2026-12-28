// Root histograms of coarse colour and unsigned gradients. No learned weights.
export const side=64;
export const dimensions=64+4*4*8;
export function describe(rgb:Uint8Array) {
  if(rgb.length!==side*side*3)throw Error('Expected a 64×64 RGB sample');
  const bins=new Float64Array(dimensions), gray=new Float64Array(side*side);
  for(let i=0;i<gray.length;i++){
    const r=rgb[3*i],g=rgb[3*i+1],b=rgb[3*i+2];
    gray[i]=(r*3+g*6+b)/10;
    const x=i%side,y=Math.floor(i/side);
    bins[(r>>6)*16+(g>>6)*4+(b>>6)]+=x>=16&&x<48&&y>=16&&y<48?3:1;
  }
  for(let y=1;y<63;y++)for(let x=1;x<63;x++){
    const i=y*side+x,dx=gray[i+1]-gray[i-1],dy=gray[i+side]-gray[i-side];
    const angle=Math.round(Math.atan2(dy,dx)*8/Math.PI+8)%8;
    bins[64+((y>>4)*4+(x>>4))*8+angle]+=Math.hypot(dx,dy);
  }
  const colour=bins.slice(0,64).reduce((a,b)=>a+b);
  const edges=bins.slice(64).reduce((a,b)=>a+b);
  if(edges<gray.length*2)return null;
  return Uint8Array.from(bins,(n,i)=>Math.round(255*Math.sqrt(n/(i<64?colour:edges))));
}
export function similarity(a:Uint8Array,b:Uint8Array){
  if(a.length!==dimensions||b.length!==dimensions)throw Error('Invalid visual descriptor');
  let sum=0,aa=0,bb=0;
  for(let i=0;i<dimensions;i++){
    sum+=a[i]*b[i];aa+=a[i]*a[i];bb+=b[i]*b[i];
  }
  if(!aa||!bb)throw Error('Empty descriptor');
  return sum/Math.sqrt(aa*bb);
}

export function sample(source:ImageData){
  const rgb=new Uint8Array(side*side*3);
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const start=4*(Math.floor((y+.5)*source.height/side)*source.width+Math.floor((x+.5)*source.width/side));
    for(let j=0;j<3;j++)rgb[(y*side+x)*3+j]=source.data[start+j];
  }
  return describe(rgb);
}

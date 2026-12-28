// Optional model supplied by the user. Never fetch a weight file or execute
// arbitrary models. The gallery uses the same order as visual-index.json.
const MODEL='3afdc8bc63b50558d6e5770f5b799bb82455c2311183a2de43803f343a29d917';
export const semanticHash='47b36c8b5b8c8905fac7b38fb1e1be9de4c205d38a620c0e43cae519a683f1c4';
export const modelBytes=24451943;
export const modelPage='https://huggingface.co/Xenova/dinov2-small/tree/c2bb04a51fab207c420665f1946016107bffc701/onnx';
async function verify(bytes:ArrayBuffer,hash:string){
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  if(Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('')!==hash)throw Error('Unexpected digest');
}
export function tensor(source:HTMLImageElement){
  const surface=document.createElement('canvas');
  surface.width=surface.height=224;
  const ctx=surface.getContext('2d')!;
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  const short=Math.min(source.width,source.height);
  const w=Math.floor(source.width*256/short),h=Math.floor(source.height*256/short);
  ctx.drawImage(source,-Math.floor((w-224)/2),-Math.floor((h-224)/2),w,h);
  const pixels=ctx.getImageData(0,0,224,224).data;
  const n=224*224,input=new Float32Array(n*3);
  const mean=[.485,.456,.406],std=[.229,.224,.225];
  for(let c=0;c<3;c++)for(let i=0;i<n;i++)input[c*n+i]=(pixels[i*4+c]/255-mean[c])/std[c];
  return input;
}

export async function semanticScores(file:File,pixels:Float32Array,count:number,signal:AbortSignal){
  if(file.size!==modelBytes||pixels.length!==3*224*224)throw Error('Bad input size');
  const weights=await file.arrayBuffer();
  await verify(weights,MODEL);
  const response=await fetch(import.meta.env.BASE_URL+'semantic.bin',{signal});
  if(!response.ok)throw Error('Missing index');
  const raw=await response.arrayBuffer();
  await verify(raw,semanticHash);
  if(raw.byteLength!==count*384*4)throw Error('Index length');
  const gallery=new Float32Array(raw);
  signal.throwIfAborted();
  const worker=new Worker(new URL('./semantic.worker.ts',import.meta.url),{type:'module'});
  let timer=0;
  const stop=()=>worker.terminate();
  try{
    const vector=await new Promise<Float32Array>((resolve,reject)=>{
      signal.addEventListener('abort',()=>reject(Error('Cancelled')),{once:true});
      timer=window.setTimeout(()=>reject(Error('Inference timeout')),60000);
      worker.onerror=()=>reject(Error('Runtime unavailable'));
      worker.onmessage=({data})=>data instanceof Float32Array&&data.length===384
        ?resolve(data):reject(Error('Invalid output'));
      worker.postMessage({weights,pixels},[weights,pixels.buffer]);
    });
    const norm=Math.hypot(...vector);
    if(!Number.isFinite(norm)||!norm)throw Error('Empty descriptor');
    return Float32Array.from({length:count},(_,i)=>{
      let dot=0;
      for(let j=0;j<384;j++)dot+=gallery[i*384+j]*vector[j];
      return dot/norm;
    });
  }finally{window.clearTimeout(timer);stop();}
}

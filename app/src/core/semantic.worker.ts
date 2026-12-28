import * as ort from 'onnxruntime-web/wasm';
import wasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';

// One job per worker. The main thread checks the fixed model hash before transfer.
ort.env.wasm.numThreads=1;
ort.env.wasm.wasmPaths={wasm:new URL(wasm,self.location.href).href};
self.onmessage=async({data}:{data:{weights:ArrayBuffer;pixels:Float32Array}})=>{
  try{
    const session=await ort.InferenceSession.create(new Uint8Array(data.weights),{executionProviders:['wasm']});
    const input=new ort.Tensor('float32',data.pixels,[1,3,224,224]);
    const out=await session.run({pixel_values:input});
    const value=out.last_hidden_state;
    if(value.dims.join(',')!=='1,257,384'||value.type!=='float32')throw Error('Unexpected model output');
    const vector=(value.data as Float32Array).slice(0,384);
    await session.release();
    self.postMessage(vector);
  }catch{self.postMessage(null);}
};

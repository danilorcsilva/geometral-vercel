import * as ort from 'onnxruntime-web/wasm';
import { MODEL_ROOT, MODEL_SIZE, WEIGHTS_NAME, modelInput, surfaceLabels } from '../lib/surface-model';
import { protectEdges } from '../lib/paint';

type Request = { id:number; pixels:Uint8ClampedArray; width:number; height:number };
const scope=globalThis as unknown as { onmessage:((event:MessageEvent<Request>)=>void)|null; postMessage:(data:unknown,transfer?:Transferable[])=>void };
ort.env.wasm.numThreads=1;
ort.env.wasm.proxy=false;
ort.env.wasm.wasmPaths='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.29.0/dist/';
let session:Promise<ort.InferenceSession>|null=null;

async function download(url:string,id:number):Promise<Uint8Array> {
  const cache=await caches.open('geometral-surface-model-v1').catch(()=>null);
  const cached=await cache?.match(url);
  if(cached)return new Uint8Array(await cached.arrayBuffer());
  const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer'});
  if(!response.ok)throw new Error('Model download failed');
  const reader=response.body?.getReader();
  if(!reader)throw new Error('Missing model data');
  const chunks:Uint8Array[]=[];let bytes=0,last=0;
  while(true) {
    const chunk=await reader.read();if(chunk.done)break;
    chunks.push(chunk.value);bytes+=chunk.value.byteLength;
    if(bytes-last>2_000_000){last=bytes;scope.postMessage({id,status:'progress',message:`A preparar a deteção… ${Math.round(bytes/1_000_000)} MB descarregados.`});}
  }
  const result=new Uint8Array(bytes);let offset=0;for(const chunk of chunks){result.set(chunk,offset);offset+=chunk.length;}
  // Only public model files are cached; never customer photographs.
  await cache?.put(url,new Response(result,{headers:{'Content-Type':'application/octet-stream'}})).catch(()=>undefined);
  return result;
}

scope.onmessage=async ({data})=>{
  const {id,pixels,width,height}=data;
  try {
    if(!session)session=(async()=>{
      const graph=await download(MODEL_ROOT+'mask2former_coco_tiny.onnx',id);
      const weights=await download(MODEL_ROOT+WEIGHTS_NAME,id);
      scope.postMessage({id,status:'progress',message:'A iniciar a deteção de paredes e teto…'});
      return ort.InferenceSession.create(graph,{executionProviders:['wasm'],externalData:[{path:WEIGHTS_NAME,data:weights}],graphOptimizationLevel:'all'});
    })();
    const model=await session;
    scope.postMessage({id,status:'progress',message:'A identificar paredes, teto e objetos…'});
    const output=await model.run({input:new ort.Tensor('float32',modelInput(pixels),[1,3,MODEL_SIZE,MODEL_SIZE])});
    if(!output.boxes || !output.einsum_9 || output.boxes.type!=='float32' || output.einsum_9.type!=='float32')throw new Error('Invalid model response');
    const safe=protectEdges(surfaceLabels(output.boxes.data as Float32Array,output.einsum_9.data as Float32Array),MODEL_SIZE,MODEL_SIZE,2);
    const labels=new Uint8Array(width*height);
    for(let y=0;y<height;y++)for(let x=0;x<width;x++)labels[y*width+x]=safe[Math.min(MODEL_SIZE-1,Math.floor(y*MODEL_SIZE/height))*MODEL_SIZE+Math.min(MODEL_SIZE-1,Math.floor(x*MODEL_SIZE/width))];
    for(const value of Object.values(output))value.dispose();
    scope.postMessage({id,status:'complete',labels},[labels.buffer]);
  }catch{
    session=null;
    scope.postMessage({id,status:'error',message:'Não foi possível concluir a deteção. Verifique a ligação ou tente outra fotografia. Nenhuma área será pintada sem deteção.'});
  }
};

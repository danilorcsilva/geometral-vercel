// Explicit integration test: first run downloads approximately 200 MB of public model files.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import sharp from 'sharp';
import {MODEL_ROOT,WEIGHTS_NAME,modelInput,surfaceLabels} from '../lib/surface-model.ts';
import {protectEdges} from '../lib/paint.ts';
const wasm=process.argv.includes('--wasm');
const ort=wasm?await import('onnxruntime-web/wasm'):await import('onnxruntime-node');
if(wasm){ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;}
await fs.mkdir('work/model',{recursive:true});
for(const [remote,local,size] of [['mask2former_coco_tiny.onnx','model.onnx',9460635],[WEIGHTS_NAME,WEIGHTS_NAME,191037440]]){
 const path=`work/model/${local}`;
 if((await fs.stat(path).catch(()=>null))?.size!==size){const response=await fetch(MODEL_ROOT+remote);assert.equal(response.status,200);const data=new Uint8Array(await response.arrayBuffer());assert.equal(data.length,size);await fs.writeFile(path,data);}
}
const graph=new Uint8Array(await fs.readFile('work/model/model.onnx'));
const weights=new Uint8Array(await fs.readFile(`work/model/${WEIGHTS_NAME}`));
const session=await ort.InferenceSession.create(graph,{...(wasm?{executionProviders:['wasm']}:{}),externalData:[{path:WEIGHTS_NAME,data:weights}]});
for(const name of wasm?['neutral']:['neutral','green','hero']){
 const pixels=await sharp(`public/images/${name}.jpg`).resize(384,384,{fit:'fill'}).ensureAlpha().raw().toBuffer();
 const started=Date.now();const output=await session.run({input:new ort.Tensor('float32',modelInput(new Uint8ClampedArray(pixels)),[1,3,384,384])});
 const labels=protectEdges(surfaceLabels(output.boxes.data,output.einsum_9.data),384,384,2);
 assert.ok(labels.filter(v=>v===1).length>10000,'Wall must be detected');
 if(name==='neutral'){assert.ok(labels.filter(v=>v===2).length>1000,'Ceiling must be detected');assert.equal(labels[340*384+80],0,'Furniture must remain protected');}
 if(name==='hero')assert.equal(labels[240*384+192],0,'Sofa must remain protected');
 const view=Buffer.from(pixels);for(let i=0;i<labels.length;i++)if(labels[i]){view[i*4]=60;view[i*4+1]=labels[i]===1?180:80;view[i*4+2]=labels[i]===1?80:220;}
 await sharp(view,{raw:{width:384,height:384,channels:4}}).png().toFile(`work/model/${name}-verified.png`);
 console.log(name,{backend:wasm?'wasm':'native',ms:Date.now()-started,wall:labels.filter(x=>x===1).length,ceiling:labels.filter(x=>x===2).length});
 for(const tensor of Object.values(output))tensor.dispose();
}
await session.release();

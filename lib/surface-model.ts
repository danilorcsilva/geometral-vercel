// Pinned ONNX export of Mask2Former Swin Tiny COCO panoptic (MIT upstream).
export const MODEL_ROOT='https://huggingface.co/NyiNyiMyo/mask2former_coco_tiny/resolve/9d4710f57cf767145f95f806bb34227b2ee83f5f/';
export const MODEL_SIZE=384;
export const WEIGHTS_NAME='mask2former_coco_tiny.onnx.data';
export function modelInput(rgba:Uint8ClampedArray):Float32Array {
  const n=MODEL_SIZE*MODEL_SIZE;
  if(rgba.length!==n*4)throw new Error('Invalid model image');
  const out=new Float32Array(n*3),means=[.485,.456,.406],std=[.229,.224,.225];
  for(let i=0;i<n;i++)for(let c=0;c<3;c++)out[c*n+i]=(rgba[4*i+c]/255-means[c])/std[c];
  return out;
}
export function surfaceLabels(classes:Float32Array,masks:Float32Array,maskWidth=96,maskHeight=96):Uint8Array {
  const count=100, classCount=134;
  if(classes.length!==count*classCount || masks.length!==count*maskWidth*maskHeight)throw new Error('Unsupported model output');
  const candidates:{q:number;label:number;confidence:number}[]=[];
  for(let q=0;q<count;q++) {
    const start=q*classCount;let max=-Infinity,label=0;
    for(let c=0;c<classCount;c++)if(classes[start+c]>max){max=classes[start+c];label=c;}
    let sum=0;for(let c=0;c<classCount;c++)sum+=Math.exp(classes[start+c]-max);
    const confidence=1/sum;
    if(label!==133 && confidence>.45)candidates.push({q,label,confidence});
  }
  const out=new Uint8Array(MODEL_SIZE*MODEL_SIZE);
  for(let y=0;y<MODEL_SIZE;y++)for(let x=0;x<MODEL_SIZE;x++) {
    const fx=Math.max(0,Math.min(maskWidth-1,(x+.5)*maskWidth/MODEL_SIZE-.5));
    const fy=Math.max(0,Math.min(maskHeight-1,(y+.5)*maskHeight/MODEL_SIZE-.5));
    const x0=Math.floor(fx),y0=Math.floor(fy),x1=Math.min(maskWidth-1,x0+1),y1=Math.min(maskHeight-1,y0+1),dx=fx-x0,dy=fy-y0;
    let best=0, bestLabel=-1;
    for(const c of candidates) {
      const b=c.q*maskWidth*maskHeight;
      const a=masks[b+y0*maskWidth+x0]*(1-dx)+masks[b+y0*maskWidth+x1]*dx;
      const d=masks[b+y1*maskWidth+x0]*(1-dx)+masks[b+y1*maskWidth+x1]*dx;
      const score=c.confidence/(1+Math.exp(-(a*(1-dy)+d*dy)));
      if(score>best){best=score;bestLabel=c.label;}
    }
    // Tiles, wood cladding and masonry are not treated as repaintable plaster.
    if(best>=.65)out[y*MODEL_SIZE+x]=bestLabel===131?1:bestLabel===118?2:0;
  }
  return out;
}

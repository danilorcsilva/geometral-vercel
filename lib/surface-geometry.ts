import { contains, validPolygon } from './paint.ts';
import type { Point } from './paint.ts';

// A quadrilateral constrains a semantic mask; it never grants permission to paint objects.
export function clipSurface(mask: Uint8Array, width: number, height: number, points: Point[]): Uint8Array {
  const output = new Uint8Array(mask.length);
  if (mask.length !== width * height || !validPolygon(points)) return output;
  for (let y=0;y<height;y++) for(let x=0;x<width;x++) {
    const i=y*width+x;
    if(mask[i] && contains({x:(x+.5)/width,y:(y+.5)/height},points)) output[i]=1;
  }
  return output;
}

type Line = { slope:number; intercept:number };
// Search for sustained straight contrast inside the selected surface. Unlike
// a colour flood fill, a corner can divide two planes with the same semantic label.
// Work on a bounded grid so tapping a large photograph stays inexpensive.
export function surfaceQuad(mask:Uint8Array, pixels:Uint8ClampedArray, width:number, height:number, seed:Point):Point[] {
  const size=192, gray=new Float32Array(size*size), eligible=new Uint8Array(size*size);
  let left=1,right=0,top=1,bottom=0;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(mask[y*width+x]) {
    left=Math.min(left,x/width);right=Math.max(right,(x+1)/width);
    top=Math.min(top,y/height);bottom=Math.max(bottom,(y+1)/height);
  }
  const fallback=[{x:left,y:top},{x:right,y:top},{x:right,y:bottom},{x:left,y:bottom}];
  if(!validPolygon(fallback))return [];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++) {
    const source=Math.min(height-1,Math.floor((y+.5)*height/size))*width+Math.min(width-1,Math.floor((x+.5)*width/size));
    gray[y*size+x]=pixels[source*4]*.2126+pixels[source*4+1]*.7152+pixels[source*4+2]*.0722;
    eligible[y*size+x]=mask[source];
  }
  const boundaries:Line[]=[{slope:0,intercept:left},{slope:0,intercept:right},{slope:0,intercept:top},{slope:0,intercept:bottom}];
  for(const vertical of [true,false]) {
    const candidates:{line:Line;score:number;position:number}[]=[];
    for(let s=-10;s<=10;s++)for(let b=4;b<size-4;b+=2) {
      const slope=s*.05,intercept=b/size;
      let visible=0,strong=0,total=0;
      for(let t=3;t<size-3;t+=2) {
        const at=Math.round(b+slope*(t-size/2));
        if(at<3||at>=size-3)continue;
        const i=vertical?t*size+at:at*size+t, delta=vertical?3:3*size;
        if(vertical?(!eligible[i-delta]||!eligible[i+delta]):(!eligible[i-delta]&&!eligible[i+delta]))continue;
        visible++;
        const contrast=Math.abs(gray[i-delta]-gray[i+delta]);
        if(contrast>14){strong++;total+=Math.min(contrast,60);}
      }
      // Short furniture edges and texture are not sufficient evidence for a plane boundary.
      if(visible<30||strong<28||strong/visible<.65)continue;
      candidates.push({line:{slope,intercept:intercept-slope*.5},score:total/(size/2),position:intercept+slope*((vertical?seed.y:seed.x)-.5)});
    }
    // Keep the strongest representative of each straight edge (nonmaximum suppression).
    candidates.sort((a,b)=>b.score-a.score);
    const kept:typeof candidates=[];
    for(const candidate of candidates)if(!kept.some(k=>Math.abs(k.position-candidate.position)<.06))kept.push(candidate);
    const coord=vertical?seed.x:seed.y, base=vertical?0:2;
    let lo=vertical?left:top,hi=vertical?right:bottom;
    for(const candidate of kept) {
      if(candidate.position<coord-.04&&candidate.position>lo){lo=candidate.position;boundaries[base]=candidate.line;}
      if(candidate.position>coord+.04&&candidate.position<hi){hi=candidate.position;boundaries[base+1]=candidate.line;}
    }
  }
  const intersect=(v:Line,h:Line):Point=>{
    const x=(v.intercept+v.slope*h.intercept)/(1-v.slope*h.slope);
    return {x:Math.max(0,Math.min(1,x)),y:Math.max(0,Math.min(1,h.intercept+h.slope*x))};
  };
  const [l,r,t,b]=boundaries, points=[intersect(l,t),intersect(r,t),intersect(r,b),intersect(l,b)];
  return validPolygon(points)&&contains(seed,points)?points:fallback;
}

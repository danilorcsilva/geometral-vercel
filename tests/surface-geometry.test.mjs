import test from 'node:test';
import assert from 'node:assert/strict';
import {surfaceQuad,clipSurface} from '../lib/surface-geometry.ts';
import {contains,recolor} from '../lib/paint.ts';

function room(slope=0) {
 const width=192,height=192,mask=new Uint8Array(width*height).fill(1),pixels=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++) {
  const i=y*width+x,shade=x<96+slope*(y-96)?210:130;
  pixels.set([shade,shade,shade,255],i*4);
  // Furniture in front of the wall must stay untouched, even inside a rectangle.
  if(x>15&&x<40&&y>100&&y<145)mask[i]=0;
 }
 return {width,height,mask,pixels};
}
for(const slope of [0,.25,-.25])test(`Straight plane boundary with perspective slope ${slope}`,()=>{
 const {width,height,mask,pixels}=room(slope);
 const points=surfaceQuad(mask,pixels,width,height,{x:.25,y:.3});
 assert.equal(points.length,4);
 assert.ok(contains({x:.25,y:.3},points));
 const clipped=clipSurface(mask,width,height,points);
 assert.equal(clipped[60*width+160],0,'Other wall plane excluded');
 assert.equal(clipped[60*width+30],1,'Selected wall preserved');
 assert.equal(clipped[120*width+25],0,'Furniture hole preserved');
 assert.ok(Math.abs(points[1].x-(.5-slope*.5))<.08,'Top corner follows perspective');
 assert.ok(Math.abs(points[2].x-(.5+slope*.5))<.08,'Bottom corner follows perspective');
 const painted=recolor(pixels,width,height,[{id:1,mask:clipped,color:'#ab7762'}]);
 for(let i=0;i<mask.length;i++)if(!clipped[i])assert.deepEqual(painted.slice(i*4,i*4+4),pixels.slice(i*4,i*4+4));
});
test('Flat wall gets a rectangle and manual corners cannot fill protected pixels',()=>{
 const {width,height,mask,pixels}=room();
 for(let i=0;i<pixels.length;i+=4)pixels.set([200,200,200,255],i);
 assert.deepEqual(surfaceQuad(mask,pixels,width,height,{x:.3,y:.3}),[{x:0,y:0},{x:1,y:0},{x:1,y:1},{x:0,y:1}]);
 const points=[{x:.1,y:.1},{x:.4,y:.15},{x:.45,y:.9},{x:.05,y:.85}];
 const clipped=clipSurface(mask,width,height,points);
 assert.equal(clipped[120*width+25],0);
 assert.equal(clipped[50*width+150],0);
 assert.equal(clipped[50*width+40],1);
 assert.equal(clipSurface(mask,width,height,[points[0],points[2],points[1],points[3]]).some(Boolean),false);
});

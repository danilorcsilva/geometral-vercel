import assert from 'node:assert/strict';
import test from 'node:test';
import { recolor, validPolygon, contains, photoType, quoteMessage } from '../lib/paint.ts';
const left=[{x:0,y:0},{x:.5,y:0},{x:.5,y:1},{x:0,y:1}];
const right=[{x:.5,y:0},{x:1,y:0},{x:1,y:1},{x:.5,y:1}];
const wall={id:1,points:left,color:'#804020'};
test('accepts supported file signatures and rejects disguised SVG / HEIC / short files',()=>{
 assert.equal(photoType(new Uint8Array([255,216,255,0])), 'image/jpeg');
 assert.equal(photoType(new Uint8Array([137,80,78,71,13,10,26,10])), 'image/png');
 assert.equal(photoType(new TextEncoder().encode('RIFF1234WEBP')), 'image/webp');
 for(const text of ['<svg><script>','ftypheic','RIFF1234WAVE','', 'PNG']) assert.equal(photoType(new TextEncoder().encode(text)),null);
});
test('validates walls and rejects crossing, negligible and out of bounds polygons',()=>{
 assert.equal(validPolygon(left),true);assert.equal(contains({x:.25,y:.5},left),true);assert.equal(contains({x:.75,y:.5},left),false);
 for(const p of [[],left.slice(0,2),[{x:0,y:0},{x:1,y:1},{x:0,y:1},{x:1,y:0}], [{x:0,y:0},{x:.0001,y:0},{x:0,y:.0001}], [{x:-1,y:0},...left], [{x:NaN,y:0},...left]]) assert.equal(validPolygon(p),false);
});
test('paints selected wall only, preserves source, alpha and relative shadows',()=>{
 const original=new Uint8ClampedArray([100,100,100,255,22,33,44,255,200,200,200,255,66,77,88,255]);
 const before=new Uint8ClampedArray(original);const result=recolor(original,2,2,[wall]);
 assert.deepEqual(original,before);assert.deepEqual(result.slice(4,8),original.slice(4,8));assert.deepEqual(result.slice(12,16),original.slice(12,16));
 assert.ok(result[0]<result[8]);assert.ok(result[0]>result[1]);assert.equal(result[3],255);
 assert.deepEqual(recolor(original,2,2,[]),before);
});
test('two wall colours stay isolated and transparent pixels are not modified',()=>{
 const original=new Uint8ClampedArray([180,180,180,255,180,180,180,255]);
 const out=recolor(original,2,1,[wall,{id:2,points:right,color:'#204080'}]);
 assert.deepEqual(Array.from(out),[128,64,32,255,32,64,128,255]);
 const transparent=new Uint8ClampedArray([20,30,40,0,180,180,180,255]);
 assert.deepEqual(recolor(transparent,2,1,[wall]).slice(0,4),transparent.slice(0,4));
});
test('invalid image dimensions and colour cannot corrupt output',()=>{
 assert.throws(()=>recolor(new Uint8ClampedArray(4),2,2,[]));
 assert.throws(()=>recolor(new Uint8ClampedArray(16),2,2,[{...wall,color:'url(malicious)'}]));
});
test('quote contains all chosen colours and encodes special characters safely',()=>{
 const text=quoteMessage([wall,{id:2,points:right,color:'#9ba58e'}],'Lisboa & Oeiras');
 assert.match(text,/Parede 1: Personalizada \(#804020\)/);assert.match(text,/Parede 2: Sálvia \(#9BA58E\)/);
 const url=new URL('https://wa.me/351912714277?text='+encodeURIComponent(text));
 assert.equal(url.pathname,'/351912714277');assert.equal(url.searchParams.get('text'),text);assert.equal([...url.searchParams].length,1);
 assert.match(text,/vou anexar/);assert.ok(!text.includes('enviada com sucesso'));
});
import {selectSurface,protectEdges} from '../lib/paint.ts';
import {surfaceLabels,modelInput} from '../lib/surface-model.ts';
test('automatic selection excludes an object enclosed by a wall and never paints it',()=>{
 const labels=new Uint8Array(20*20).fill(1);for(let y=7;y<13;y++)for(let x=7;x<13;x++)labels[y*20+x]=0;
 const selection=selectSurface(labels,20,20,{x:.2,y:.2});assert.ok(selection);assert.equal(selection.kind,'Parede');
 const source=new Uint8ClampedArray(20*20*4).fill(180);const result=recolor(source,20,20,[{id:1,color:'#336699',...selection}]);
 for(let y=7;y<13;y++)for(let x=7;x<13;x++){const i=(y*20+x)*4;assert.deepEqual(result.slice(i,i+4),source.slice(i,i+4));}
 assert.equal(selectSurface(labels,20,20,{x:.5,y:.5}),null);
});
test('wall selection does not cross into ceiling or disconnected walls',()=>{
 const labels=new Uint8Array(40*20);for(let y=0;y<20;y++)for(let x=0;x<40;x++)labels[y*40+x]=y<5?2:x===20?0:1;
 const selection=selectSurface(labels,40,20,{x:.1,y:.8});assert.ok(selection);assert.equal(selection.mask[1],0);assert.equal(selection.mask[19*40+35],0);
 const ceiling=selectSurface(labels,40,20,{x:.5,y:.1});assert.equal(ceiling?.kind,'Teto');
 assert.equal(selectSurface(new Uint8Array(2),40,20,{x:.1,y:.1}),null);
});
test('object edges are conservatively protected',()=>{
 const labels=new Uint8Array(100).fill(1);labels[55]=0;const protectedMask=protectEdges(labels,10,10,1);
 for(const i of [44,45,46,54,55,56,64,65,66])assert.equal(protectedMask[i],0);assert.equal(protectedMask[11],1);
});
test('semantic classifier accepts wall and ceiling but rejects strong object predictions and uncertainty',()=>{
 const classes=new Float32Array(100*134).fill(-20), masks=new Float32Array(100*96*96).fill(-20);
 for(let q=0;q<100;q++)classes[q*134+133]=20;
 for(const [q,label] of [[0,131],[1,118],[2,57]]){classes[q*134+133]=-20;classes[q*134+label]=20;}
 for(let y=0;y<96;y++)for(let x=0;x<96;x++){const i=y*96+x;masks[(y<20?1:0)*96*96+i]=15;if(x>35&&x<60&&y>35&&y<60){masks[2*96*96+i]=25;masks[i]=-20;}}
 const result=surfaceLabels(classes,masks);assert.equal(result[5*384+5],2);assert.equal(result[300*384+50],1);assert.equal(result[190*384+190],0);
 const unknown=new Float32Array(100*134);assert.ok(surfaceLabels(unknown,masks).every(x=>x===0));
 assert.throws(()=>modelInput(new Uint8ClampedArray(4)));
});

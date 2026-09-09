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

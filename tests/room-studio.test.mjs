import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import fs from 'node:fs/promises';
import {COLOURS,FINISHES,ROOMS,validSelection} from '../lib/room-catalog.ts';
import {renderRoom} from '../lib/room-render.ts';
import {validJpeg,enquiryInput} from '../lib/enquiry-validation.ts';
import {passwordHash,passwordMatches} from '../lib/passwords.ts';
test('Catalog validates all catalog combinations and rejects arbitrary values',()=>{
 let count=0;for(const r of ROOMS)for(const c of COLOURS)for(const f of FINISHES){assert.ok(validSelection({room:r.id,colour:c.id,finish:f.id}));count++;}assert.equal(count,ROOMS.length*COLOURS.length*FINISHES.length);assert.equal(validSelection({room:'sala',colour:'#fff',finish:'mate'}),false);
});
test('Prepared scenes paint their wall but preserve furniture and give distinct materials',async()=>{
 await fs.mkdir('work/room-tests',{recursive:true});
 for(const room of ROOMS){
  const {data,info}=await sharp(`public${room.image}`).ensureAlpha().raw().toBuffer({resolveWithObject:true}),source=new Uint8ClampedArray(data);
  const selection={room:room.id,colour:'terracota',finish:'mate'},painted=renderRoom(source,info.width,info.height,selection);
  const at=(x,y)=>Math.floor(y*info.height)*info.width*4+Math.floor(x*info.width)*4;
  assert.notDeepEqual(painted.slice(at(.5,.3),at(.5,.3)+4),source.slice(at(.5,.3),at(.5,.3)+4));
  for(const [x,y] of [[.5,.8],[.3,.9],[.8,.9]])assert.deepEqual(painted.slice(at(x,y),at(x,y)+4),source.slice(at(x,y),at(x,y)+4));
  await sharp(painted,{raw:{width:info.width,height:info.height,channels:4}}).resize(960).jpeg().toFile(`work/room-tests/${room.id}.jpg`);
  if(room.id==='sala')for(const f of FINISHES.slice(1)){const textured=renderRoom(source,info.width,info.height,{...selection,finish:f.id});assert.notDeepEqual(textured,painted);assert.deepEqual(textured.slice(at(.5,.8),at(.5,.8)+4),source.slice(at(.5,.8),at(.5,.8)+4));}
 }
});
test('Upload signatures, pixel bounds and form values are validated server-side',async()=>{
 const jpeg=await sharp({create:{width:200,height:150,channels:3,background:'#fff'}}).jpeg().toBuffer();assert.ok(validJpeg(jpeg));assert.equal(validJpeg(new TextEncoder().encode('<svg onload=alert(1)>')),false);
 assert.equal(validJpeg(await sharp({create:{width:2000,height:150,channels:3,background:'#fff'}}).jpeg().toBuffer()),false);
 const f=new FormData();for(const [k,v] of Object.entries({name:'Cliente teste',contact:'teste@example.invalid',location:'Lisboa',notes:'',consent:'yes',selection:JSON.stringify({room:'sala',colour:'neve',finish:'mate'})}))f.set(k,v);assert.equal(enquiryInput(f).name,'Cliente teste');f.set('consent','no');assert.throws(()=>enquiryInput(f));
});
test('Passwords have random salts and wrong passwords never authenticate',async()=>{const a=await passwordHash('A long test password 123!'),b=await passwordHash('A long test password 123!');assert.notEqual(a,b);assert.ok(await passwordMatches('A long test password 123!',a));assert.equal(await passwordMatches('incorrect',a),false);});

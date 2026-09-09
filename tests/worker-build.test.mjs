import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
test('prepared room studio ships no detection worker or model runtime',()=>{
 const chunks='dist/client/_next/static/chunks';
 const source=fs.readdirSync(chunks).filter(f=>f.endsWith('.js')).map(f=>fs.readFileSync(path.join(chunks,f),'utf8')).join('\n');
 assert.ok(source.includes('Guardar escolha e preparar WhatsApp'));
 assert.ok(!source.includes('surface.worker-'));
 assert.ok(!source.includes('mask2former_coco_tiny'));
 for(const name of ['sala','quarto','cozinha'])assert.ok(fs.existsSync(`dist/client/images/rooms/${name}.jpg`));
});

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
test('production worker constructor uses a deployed HTTP asset rather than a build-machine file URL',()=>{
 const base='dist/client';const chunks=path.join(base,'_next/static/chunks');
 const sources=fs.readdirSync(chunks).filter(f=>f.endsWith('.js')).map(f=>fs.readFileSync(path.join(chunks,f),'utf8'));
 const page=sources.find(s=>s.includes('surface.worker-'));assert.ok(page,'Simulator must reference its worker');
 const match=page.match(/new Worker\(([`"'])([^`"']*surface\.worker-[^`"']+)\1/);
 assert.ok(match,'Worker must use a direct same-origin URL; nested new URL can receive a file:// SSR base');
 const url=new URL(match[2],'https://geometral-premium.logins-pt.chatgpt.site');
 assert.equal(url.protocol,'https:');assert.equal(url.host,'geometral-premium.logins-pt.chatgpt.site');
 assert.ok(fs.existsSync(path.join(base,url.pathname)),'Referenced worker must be included in the deployment');
 assert.ok(!page.includes('file:///ROOT/components/paint-simulator.tsx'),'No build-machine path can be shipped for worker construction');
});

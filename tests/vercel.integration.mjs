import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {Pool} from 'pg';
import sharp from 'sharp';
import {chromium,expect} from '@playwright/test';
const origin='http://localhost:3100';
assert.equal(new URL(process.env.DATABASE_URL).hostname,'ep-proud-cell-b2ovi1yx-pooler.c-6.eu-central-1.aws.neon.tech','Tests require the isolated validation branch');
const db=new Pool({connectionString:process.env.DATABASE_URL,max:1});
const credentials={username:'validation_admin',password:randomBytes(24).toString('hex')};
const call=(path,options={})=>fetch(origin+path,{...options,headers:{Origin:origin,...options.headers}});
const posts=[],requests=[];let cookie='',browser;
try{
 assert.equal((await call('/api/health')).status,200);
 const auth=await(await call('/api/acesso')).json();assert.equal(auth.demo,false);assert.equal(auth.user,null);assert.equal(auth.canSetup,true);
 for(const path of ['/api/pedidos','/api/admin/novidades','/api/pedidos/unknown/fotos/0'])assert.equal((await call(path)).status,401);
 const login=(extra={},headers={})=>call('/api/acesso',{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify({...credentials,...extra})});
 assert.equal((await login({setup:true})).status,403);
 assert.equal((await login({setup:true,setupToken:process.env.GEOMETRAL_SETUP_TOKEN},{Origin:'https://foreign.invalid'})).status,403);
 let r=await login({setup:true,setupToken:process.env.GEOMETRAL_SETUP_TOKEN});assert.equal(r.status,201);cookie=r.headers.get('set-cookie').split(';')[0];assert.match(r.headers.get('set-cookie'),/HttpOnly/);assert.match(r.headers.get('set-cookie'),/Secure/);
 assert.equal((await login({setup:true,setupToken:process.env.GEOMETRAL_SETUP_TOKEN})).status,403);
 assert.equal((await login({password:'wrong'})).status,401);assert.equal((await login()).status,200);
 const jpeg=await sharp({create:{width:300,height:220,channels:3,background:'#c6b293'}}).jpeg().toBuffer();
 const newsForm=(status='draft',page='novidades')=>{const f=new FormData();for(const [k,v] of Object.entries({title:'Validação de publicação',body:'Conteúdo de teste isolado. <script>alert(1)</script>',page,status}))f.set(k,v);return f;};
 let f=newsForm();f.set('image',new File([jpeg],'test.jpg',{type:'image/jpeg'}));
 assert.equal((await call('/api/admin/novidades',{method:'POST',body:f})).status,401);
 r=await call('/api/admin/novidades',{method:'POST',headers:{Cookie:cookie},body:f});assert.equal(r.status,201);const newsId=(await r.json()).id;posts.push(newsId);
 assert.equal((await(await call('/api/novidades')).json()).items.length,0);
 assert.equal((await call(`/api/novidades/${newsId}/imagem`)).status,404);
 assert.equal((await call(`/api/novidades/${newsId}/imagem`,{headers:{Cookie:cookie}})).status,200);
 f=newsForm('published');f.set('id',newsId);assert.equal((await call('/api/admin/novidades',{method:'PUT',headers:{Cookie:cookie,Origin:'https://foreign.invalid'},body:f})).status,403);
 assert.equal((await call('/api/admin/novidades',{method:'PUT',headers:{Cookie:cookie},body:f})).status,200);
 assert.equal((await(await call('/api/novidades')).json()).items[0].id,newsId);
 assert.equal((await call(`/api/novidades/${newsId}/imagem`)).status,200);
 for(const page of ['inicio','servicos','inspiracao','sobre']){f=newsForm('published',page);f.set('id',newsId);assert.equal((await call('/api/admin/novidades',{method:'PUT',headers:{Cookie:cookie},body:f})).status,200);assert.equal((await(await call('/api/novidades?page='+page)).json()).items[0].id,newsId);}
 f=newsForm('draft');f.set('id',newsId);assert.equal((await call('/api/admin/novidades',{method:'PUT',headers:{Cookie:cookie},body:f})).status,200);assert.equal((await call(`/api/novidades/${newsId}/imagem`)).status,404);
 f=newsForm();f.set('page','../../admin');assert.equal((await call('/api/admin/novidades',{method:'POST',headers:{Cookie:cookie},body:f})).status,400);
 f=newsForm();f.set('image',new File(['<svg/>'],'image.jpg',{type:'image/jpeg'}));assert.equal((await call('/api/admin/novidades',{method:'POST',headers:{Cookie:cookie},body:f})).status,400);
 const enquiryForm=()=>{const f=new FormData();for(const [k,v] of Object.entries({name:'Validação isolada',contact:'validation@example.invalid',location:'Lisboa',notes:'Teste isolado',consent:'yes',selection:JSON.stringify({room:'sala',colour:'neve',finish:'mate'})}))f.set(k,v);return f;};
 f=enquiryForm();f.set('photos',new File(['<svg/>'],'test.jpg',{type:'image/jpeg'}));assert.equal((await call('/api/pedidos',{method:'POST',body:f})).status,400);
 f=enquiryForm();f.set('photos',new File([jpeg],'test.jpg',{type:'image/jpeg'}));r=await call('/api/pedidos',{method:'POST',body:f});assert.equal(r.status,201);const enquiryId=(await r.json()).id;requests.push(enquiryId);
 assert.equal((await call('/api/pedidos/'+enquiryId)).status,401);const detail=await(await call('/api/pedidos/'+enquiryId,{headers:{Cookie:cookie}})).json();assert.equal(detail.selection.room,'sala');assert.equal(detail.photos.length,1);
 assert.equal((await call(detail.photos[0])).status,401);r=await call(detail.photos[0],{headers:{Cookie:cookie}});assert.equal(r.status,200);assert.match(r.headers.get('content-disposition'),/attachment/);
 assert.equal((await call('/api/pedidos/'+enquiryId,{method:'DELETE',headers:{Cookie:cookie,Origin:'https://foreign.invalid'}})).status,403);
 browser=await chromium.launch({headless:true});
 for(const width of [390,768,1000,1440]){
  const page=await browser.newPage({viewport:{width,height:844}});await page.route('https://www.instagram.com/**',route=>route.abort());
  for(const [label,target] of [['Simulador','/#simulador'],['Serviços','/#servicos'],['Inspiração','/#inspiracao'],['Contactos','/#contacto'],['A Geometral','/#sobre'],['Novidades','/novidades']]){
   await page.goto(origin+'/novidades');if(width<=1000)await page.locator('.mobile-navigation summary').click();
   const nav=width<=1000?page.locator('.mobile-navigation nav'):page.locator('.desktop-navigation');await nav.getByRole('link',{name:label,exact:true}).click();await page.waitForURL(origin+target);
   if(target.includes('#')){await expect.poll(async()=>{const rect=await page.locator(target.slice(1)).boundingBox();return !!rect&&rect.y<844&&rect.y>-100;},{message:`Anchor ${target} at ${width}px`,timeout:5000}).toBe(true);}
  }
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'No horizontal overflow');await page.close();
 }
 const page=await browser.newPage({viewport:{width:390,height:844}});await page.goto(origin+'/novidades');await page.locator('.mobile-navigation summary').focus();await page.keyboard.press('Enter');assert.equal(await page.locator('.mobile-navigation').getAttribute('open'),'');await page.keyboard.press('Escape');assert.equal(await page.locator('.mobile-navigation').getAttribute('open'),null);
 await page.goto(origin+'/admin');await page.getByLabel('Utilizador',{exact:true}).fill(credentials.username);await page.getByLabel('Palavra-passe',{exact:true}).fill(credentials.password);await page.getByRole('button',{name:'Entrar',exact:true}).click();await page.getByRole('heading',{name:'As suas novidades.'}).waitFor();await page.getByLabel('Título',{exact:true}).fill('Novidade criada no painel');await page.getByLabel('Texto',{exact:true}).fill('Conteúdo introduzido através da interface.');await page.locator('select[name=status]').selectOption('published');await page.getByRole('button',{name:'Guardar novidade'}).click();await page.getByText('Novidade publicada na página escolhida.').waitFor();const created=(await(await call('/api/novidades')).json()).items.find(i=>i.title==='Novidade criada no painel');assert.ok(created);posts.push(created.id);await page.goto(origin+'/novidades');await page.getByRole('heading',{name:'Novidade criada no painel'}).waitFor();await page.screenshot({path:'work/mobile-news.png',fullPage:true});await page.close();
 console.log('PASS: Neon persistence, setup protection, authentication, CSRF, private uploads, draft visibility, publishing destinations, and responsive navigation at 390/768/1000/1440px.');
}finally{
 if(browser)await browser.close();
 for(const id of posts)await call('/api/admin/novidades?id='+id,{method:'DELETE',headers:{Cookie:cookie}});
 for(const id of requests)await call('/api/pedidos/'+id,{method:'DELETE',headers:{Cookie:cookie}});
 if(cookie){await call('/api/acesso',{method:'DELETE',headers:{Cookie:cookie}});assert.equal((await call('/api/pedidos',{headers:{Cookie:cookie}})).status,401);}
 await db.query("DELETE FROM staff WHERE username='validation_admin'");await db.query('DELETE FROM limits');await db.end();
}

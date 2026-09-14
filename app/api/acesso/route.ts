import {connection} from '@/lib/database';
import {authorized,canSetup,dev,json,limitedBody,makeSession,rateLimit,sameOrigin,staffSession,validSetupToken} from '@/lib/enquiry-server';
import {digest,passwordHash,passwordMatches} from '@/lib/passwords';
export async function GET(request:Request){try{return json({user:await authorized(request),canSetup:await canSetup(),demo:dev});}catch{return json({error:'O acesso está temporariamente indisponível.'},503);}}
export async function POST(request:Request){
 if(!sameOrigin(request))return json({error:'Origem inválida.'},403);
 try{
  if(!await rateLimit(request,'login',8,900))return json({error:'Demasiadas tentativas. Aguarde 15 minutos.'},429);
  const body=await(await limitedBody(request,2048)).json() as {username?:unknown;password?:unknown;setup?:unknown;setupToken?:unknown};
  if(typeof body.username!=='string'||!/^[a-zA-Z0-9._-]{3,60}$/.test(body.username)||typeof body.password!=='string'||body.password.length>128)return json({error:'Utilizador ou palavra-passe inválidos.'},400);
  if(body.setup===true){
   if(!validSetupToken(body.setupToken)||!await canSetup())return json({error:'A configuração inicial não está disponível para este acesso.'},403);
   if(body.password.length<14)return json({error:'Use uma palavra-passe com pelo menos 14 caracteres.'},400);
   await connection().query('INSERT INTO staff(id,username,password,created) VALUES(1,$1,$2,$3)',[body.username.toLowerCase(),await passwordHash(body.password),Math.floor(Date.now()/1000)]);
   return json({ok:true},201,{'Set-Cookie':await makeSession(1)});
  }
  const user=(await connection().query<{id:number;password:string}>('SELECT id,password FROM staff WHERE username=$1',[body.username.toLowerCase()])).rows[0];
  const match=await passwordMatches(body.password,user?.password??'00000000000000000000000000000000:0000000000000000000000000000000000000000000000000000000000000000');
  if(!match||!user)return json({error:'Utilizador ou palavra-passe inválidos.'},401);
  return json({ok:true},200,{'Set-Cookie':await makeSession(user.id)});
 }catch{return json({error:'Não foi possível concluir o acesso. Tente novamente.'},503);}
}
export async function DELETE(request:Request){
 if(!sameOrigin(request))return json({error:'Origem inválida.'},403);
 try{if(await staffSession(request)){const token=request.headers.get('cookie')?.match(/(?:^|;\s*)geometral_session=([a-f0-9]{64})/)?.[1];if(token)await connection().query('DELETE FROM sessions WHERE token=$1',[await digest(token)]);}return json({ok:true},200,{'Set-Cookie':`geometral_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${dev?'':'; Secure'}`});}catch{return json({error:'Não foi possível terminar a sessão.'},503);}
}

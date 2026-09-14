'use client';
import {useEffect,useRef,useState} from 'react';
const KEY='geometral-cookie-preference-v1';
export default function CookiePreferences(){
 const [banner,setBanner]=useState(false);const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const frame=requestAnimationFrame(()=>{try{const saved=JSON.parse(localStorage.getItem(KEY)??'null') as {until?:number}|null;setBanner(!saved?.until||saved.until<Date.now());}catch{setBanner(true);}});return()=>cancelAnimationFrame(frame);},[]);
 function accept(){try{localStorage.setItem(KEY,JSON.stringify({necessary:true,until:Date.now()+180*86400000}));}catch{/* The acknowledgement still applies to this page when storage is unavailable. */}setBanner(false);dialog.current?.close();}
 function details(){dialog.current?.showModal();}
 return <><button className="footer-cookie-link" type="button" onClick={details}>Preferências de cookies</button>
  {banner&&<aside className="cookie-banner" aria-label="Informação sobre cookies"><div><strong>Cookies e conteúdo externo.</strong><p>Usamos cookies para o acesso seguro à área da equipa. Na página Novidades, as publicações do Instagram carregam automaticamente e podem utilizar cookies de terceiros.</p></div><div className="cookie-actions"><button type="button" onClick={details}>Ver detalhes</button><button type="button" className="cookie-accept" onClick={accept}>Entendido</button></div></aside>}
  <dialog ref={dialog} className="cookie-dialog" aria-labelledby="cookie-title"><h2 id="cookie-title">Preferências de cookies</h2><p>A aplicação utiliza cookies necessários para o acesso seguro. As publicações do Instagram carregam automaticamente na página Novidades.</p><h3>Acesso seguro</h3><p>O cookie de sessão da Geometral mantém a equipa autenticada durante até 8 horas e é removido ao terminar a sessão. A plataforma Sites gere também o seu próprio acesso ao site.</p><h3>Publicações do Instagram</h3><p>Ao abrir a página Novidades, o navegador liga-se ao Instagram para apresentar as publicações. O Instagram pode utilizar cookies e receber dados de navegação.</p><h3>A sua preferência</h3><p>A confirmação deste aviso fica guardada neste navegador durante 180 dias. Pode consultar esta informação novamente no rodapé. Não afeta as cores escolhidas nem autoriza o envio de fotografias.</p><div className="cookie-actions"><button type="button" onClick={()=>dialog.current?.close()}>Fechar</button><button type="button" className="cookie-accept" onClick={accept}>Entendido</button></div></dialog>
 </>;
}

/* Kora web — entrada (criar conta, entrar, senha nova), consentimento e conta. Só entra na versão web (scripts/build-web.mjs). */
const KORA_WEB=(()=>{
  const URL_="https://kejorukyauqfrztasvmr.supabase.co", CHAVE="sb_publishable_E377cgX9H2OFfs3dQt4c8w_uHzRKsY5"; /* chave pública: quem protege os dados é a RLS */
  const TERMOS="1", SESSAO="kora-sessao", ACEITE="kora-aceite";
  const hash=new URLSearchParams(location.hash.slice(1)), recuperar=hash.get("type")==="recovery", hashErro=hash.get("error_code")||hash.get("error");
  /* rede travada não pode prender a tela: 12 s e desiste */
  const comPrazo=(u,op={})=>{ const c=new AbortController(), t=setTimeout(()=>c.abort(),12000); if(op.signal) op.signal.addEventListener("abort",()=>c.abort()); return fetch(u,Object.assign({},op,{signal:c.signal})).finally(()=>clearTimeout(t)); };
  const sb=supabase.createClient(URL_,CHAVE,{auth:{flowType:"implicit",storageKey:SESSAO,persistSession:true,autoRefreshToken:true,detectSessionInUrl:true},global:{fetch:comPrazo}});
  let nuvem=null, email="", uid=null, saindo=false;
  const E=()=>document.getElementById("entrada"), W=()=>document.querySelector(".wrap");
  const lsGet=k=>{ try{ return localStorage.getItem(k); }catch(e){ return null; } }, lsSet=(k,v)=>{ try{ localStorage.setItem(k,v); }catch(e){} };
  const mostrar=on=>{ E().hidden=!on; W().hidden=on; document.body.classList.toggle("fora",on); };
  const casa=()=>location.origin+location.pathname;
  const ERROS=[[/invalid login/i,"E-mail ou senha não conferem."],[/not confirmed/i,"Confirme o seu e-mail primeiro: o link está na sua caixa de entrada (ou no spam)."],[/already registered|already exists/i,"Este e-mail já tem conta. Toque em Entrar."],
    [/weak|at least|password should/i,"Senha fraca: use 8 caracteres ou mais, com letras e números."],[/rate limit|too many|security purposes/i,"Muitas tentativas seguidas. Espere alguns minutos e tente de novo."],[/same password|different from/i,"Use uma senha diferente da anterior."],
    [/invalid.*email|email.*invalid/i,"Confira o e-mail digitado."],[/signups? not allowed|disabled/i,"O cadastro está fechado no momento."],[/fetch|network|abort/i,"Sem conexão. Verifique a internet e tente de novo."]];
  const traduz=e=>{ const m=String((e&&e.message)||e||""); const x=ERROS.find(([r])=>r.test(m)); return x?x[1]:"Não deu certo agora. Tente de novo em instantes."; };
  const campo=(id,rot,tipo,ac,ex)=>`<label for="${id}">${rot}<input id="${id}" name="${id}" type="${tipo}" autocomplete="${ac}" required ${ex||""}></label>`;
  const olho=`<button type="button" class="link olho" data-olho>Mostrar senha</button>`;

  function exemplo(){ const pl=buildPlan({exp:"ate6",objetivo:"hipertrofia",dias:[1,3,5],tempo:60,local:"completa",dores:[],prioridades:[],habilidades:[],esportes:[],cardio:"sim",inicio:todayISO()}), d=pl.days[0];
    return `<figure class="amostra"><figcaption>Exemplo: 3 dias por semana, 60 min, academia</figcaption><b>${esc(DOWN[d.dow[0]])} · ${esc(d.n)}</b><ul>${d.ex.slice(0,6).map(e=>`<li><span>${esc(e.opts[0])}</span><small>${e.sets} × ${e.lo}–${e.hi}</small></li>`).join("")}</ul></figure>`; }
  function moldura(form){ E().innerHTML=`<div class="ent"><section class="ent-a"><div class="marca"><i></i><b>Kora</b></div>
      <h1>O treino montado para a sua rotina</h1><p class="lead">Responda algumas perguntas e receba sua ficha de musculação, com a carga de cada treino e o motivo de cada escolha.</p>
      <svg class="ecg" viewBox="0 0 300 46" preserveAspectRatio="none" aria-hidden="true"><path class="base" d="M0 30H300"/><path pathLength="1" d="${ECG_D}"/></svg>
      ${exemplo()}</section>
    <section class="ent-b"><div class="card forma">${form}</div><p class="legal"><a href="termos.html">Termos de uso</a> · <a href="privacidade.html">Privacidade</a></p></section></div>`;
    E().querySelectorAll("[data-olho]").forEach(b=>b.onclick=()=>{ const i=E().querySelectorAll('input[name^="senha"]'), v=i[0].type==="password"; i.forEach(x=>x.type=v?"text":"password"); b.textContent=v?"Esconder senha":"Mostrar senha"; });
    mostrar(true); }
  const msg=(t,ok)=>{ const m=E().querySelector("#entMsg"); if(m){ m.textContent=t; m.className="entmsg"+(ok?" ok":""); m.hidden=!t; } };
  function aoEnviar(f){ const fm=E().querySelector("form"), b=fm.querySelector("button[type=submit]"); fm.onsubmit=async ev=>{ ev.preventDefault(); if(b.disabled) return; b.disabled=true; msg(""); try{ await f(id=>fm.querySelector("#"+id).value); }catch(e){ msg(traduz(e)); } b.disabled=false; }; }
  const senhaOk=s=>s.length>=8&&/[a-z]/i.test(s)&&/\d/.test(s);

  /* tela de entrada: resolve com a sessão */
  function tela(modo,aviso){ return new Promise(ok=>{ const ir=(m,a)=>{ const criar=m==="criar";
      if(m==="esqueci"){ moldura(`<h2>Criar uma senha nova</h2><p class="exnote">Enviamos um link para o seu e-mail.</p><form>${campo("email","E-mail","email","email",'inputmode="email"')}<p id="entMsg" class="entmsg" role="alert" hidden></p><button class="btn" type="submit">Enviar link</button></form><button class="link" type="button" data-ir="entrar">Voltar</button>`);
        aoEnviar(async v=>{ const r=await sb.auth.resetPasswordForEmail(v("email").trim(),{redirectTo:casa()}); if(r.error) throw r.error; msg("Se este e-mail tiver conta, o link chega em alguns minutos. Veja também o spam.",true); }); }
      else { moldura(`<h2>${criar?"Crie sua conta":"Entre na sua conta"}</h2><div id="entGoogle" hidden><button class="ghost google" type="button">Continuar com o Google</button><p class="ou">ou com e-mail</p></div>
          <form>${campo("email","E-mail","email","email",'inputmode="email"')}${campo("senha","Senha","password",criar?"new-password":"current-password",criar?'minlength="8" aria-describedby="senhaDica"':"")}
          ${criar?'<p class="note" id="senhaDica">8 caracteres ou mais, com letras e números.</p>':""}${olho}<p id="entMsg" class="entmsg" role="alert" hidden></p>
          <button class="btn" type="submit">${criar?"Criar conta":"Entrar"}</button></form>
          <p class="troca">${criar?"Já tem conta?":"Ainda não tem conta?"} <button class="link" type="button" data-ir="${criar?"entrar":"criar"}">${criar?"Entrar":"Criar conta"}</button></p>${criar?"":'<button class="link" type="button" data-ir="esqueci">Esqueci minha senha</button>'}`);
        aoEnviar(async v=>{ const c={email:v("email").trim(),password:v("senha")};
          if(criar&&!senhaOk(c.password)){ msg("Senha fraca: use 8 caracteres ou mais, com letras e números."); return; }
          const r=criar?await sb.auth.signUp(Object.assign(c,{options:{emailRedirectTo:casa()}})):await sb.auth.signInWithPassword(c);
          if(r.error) throw r.error;
          if(r.data.session) ok(r.data.session); else { ir("entrar"); msg("Falta confirmar: abra o link que enviamos para "+c.email+". Se este e-mail já tinha conta, é só entrar.",true); } });
        google(); }
      if(a) msg(a); E().querySelectorAll("[data-ir]").forEach(b=>b.onclick=()=>ir(b.dataset.ir)); };
    ir(modo,aviso); }); }
  let temGoogle=null;
  async function google(){ if(temGoogle===null){ try{ const r=await comPrazo(URL_+"/auth/v1/settings",{headers:{apikey:CHAVE}}); temGoogle=!!((await r.json()).external||{}).google; }catch(e){ return; } }
    const g=E().querySelector("#entGoogle"); if(!g||!temGoogle) return; g.hidden=false; g.querySelector("button").onclick=async()=>{ const r=await sb.auth.signInWithOAuth({provider:"google",options:{redirectTo:casa()}}); if(r.error) msg(traduz(r.error)); }; }
  function senhaNova(){ return new Promise(ok=>{ moldura(`<h2>Escolha a senha nova</h2><form>${campo("senha","Senha nova","password","new-password",'minlength="8"')}<p class="note">8 caracteres ou mais, com letras e números.</p>${olho}<p id="entMsg" class="entmsg" role="alert" hidden></p><button class="btn" type="submit">Salvar senha</button></form>`);
    aoEnviar(async v=>{ if(!senhaOk(v("senha"))){ msg("Senha fraca: use 8 caracteres ou mais, com letras e números."); return; } const r=await sb.auth.updateUser({password:v("senha")}); if(r.error) throw r.error; ok(); }); }); }
  /* LGPD: dado de saúde precisa de consentimento específico e destacado, separado dos termos */
  function aceite(){ return new Promise(ok=>{ moldura(`<h2>Antes de começar</h2><form>
      <label class="marcar"><input type="checkbox" id="cIdade" required><span>Tenho 18 anos ou mais.</span></label>
      <label class="marcar"><input type="checkbox" id="cTermos" required><span>Li e aceito os <a href="termos.html" target="_blank" rel="noopener">Termos de uso</a> e a <a href="privacidade.html" target="_blank" rel="noopener">Política de privacidade</a>.</span></label>
      <label class="marcar saude"><input type="checkbox" id="cSaude" required><span><b>Dados de saúde:</b> autorizo o Kora a guardar as informações de saúde que eu informar (dores, peso, sono, frequência cardíaca) só para montar e acompanhar o meu treino. Posso apagar tudo quando quiser.</span></label>
      <p id="entMsg" class="entmsg" role="alert" hidden></p><button class="btn" type="submit">Continuar</button></form><button class="link" type="button" id="cSair">Sair</button>`);
    E().querySelector("#cSair").onclick=()=>sair(true);
    aoEnviar(async()=>{ const r=await sb.from("consentimentos").insert({versao:TERMOS,maior_de_idade:true,termos:true,dados_saude:true}); if(r.error&&r.error.code!=="23505") throw r.error; ok(); }); }); }
  async function garantirAceite(){ if(lsGet(ACEITE)===uid+":"+TERMOS) return;
    for(;;){ const r=await sb.from("consentimentos").select("versao").eq("user_id",uid).eq("versao",TERMOS); if(!r.error){ if(!r.data.length) await aceite(); break; }
      await new Promise(ok=>{ moldura(`<h2>Sem conexão</h2><p class="exnote">Preciso da internet para abrir a sua conta pela primeira vez neste aparelho.</p><button class="btn" type="button" id="deNovo">Tentar de novo</button>`); E().querySelector("#deNovo").onclick=ok; }); }
    lsSet(ACEITE,uid+":"+TERMOS); }

  async function entrar(){ let s=null, r={}; try{ r=await sb.auth.getSession(); s=r.data&&r.data.session; }catch(e){}
    if(recuperar&&s){ await senhaNova(); }
    /* sem internet e com o acesso vencido: a sessão continua guardada; abre com a cópia do aparelho */
    if(!s){ let g=null; try{ g=JSON.parse(lsGet(SESSAO)||"null"); }catch(e){} if(g&&g.user&&lsGet(ACEITE)===g.user.id+":"+TERMOS) s=g; }
    if(!s) s=await tela(lsGet("kora-volta")?"entrar":"criar",hashErro?"Este link venceu ou já foi usado. Peça outro ou entre com a sua senha.":"");
    if(location.hash) history.replaceState(null,"",location.pathname);
    uid=s.user.id; email=s.user.email||""; lsSet("kora-volta","1");
    /* aparelho compartilhado: o que ficou de outra conta sai antes de abrir */
    let dono=null; try{ dono=(JSON.parse(lsGet(NUVEM_CACHE)||lsGet(NUVEM_FILA)||"null")||{}).uid; }catch(e){}
    if(dono!==uid){ const a=lsGet(ACEITE); limparAparelho(); if(a===uid+":"+TERMOS) lsSet(ACEITE,a); }
    await garantirAceite();
    nuvem=criarNuvem(sb,uid,{avisar:t=>setStatus(t),mudou:rede}); rede(nuvem.pendentes());
    addEventListener("online",()=>{ if(nuvem.pendentes()) nuvem.enviar().then(x=>{ if(x.ok) setStatus("Conexão de volta: tudo enviado."); }); });
    setInterval(()=>{ if(nuvem.pendentes()&&navigator.onLine) nuvem.enviar(); },30000);
    sb.auth.onAuthStateChange(ev=>{ if(ev==="SIGNED_OUT"&&!saindo) location.reload(); });
    mostrar(false); return {db:nuvem,uid}; }
  /* aviso fixo enquanto houver algo esperando a internet */
  function rede(n){ let r=document.getElementById("rede"); if(!n){ if(r) r.remove(); return; } if(!r){ r=document.createElement("p"); r.id="rede"; r.setAttribute("role","status"); document.querySelector(".wrap>header").append(r); } r.textContent="Sem internet: guardado aqui, envio depois"; }
  async function sair(direto){ if(nuvem&&!direto){ await nuvem.enviar(); if(nuvem.pendentes()){ setStatus("Há treinos esperando a internet. Conecte-se antes de sair, para não perder nada."); return; } }
    saindo=true; try{ await sb.auth.signOut({scope:"local"}); }catch(e){} try{ localStorage.removeItem(SESSAO); }catch(e){} limparAparelho(); location.replace(casa()); }

  const contaHtml=()=>`<article class="card" id="contaBox"><div class="exname">Sua conta</div><p class="exnote">${esc(email)}</p>
      <div class="askrow"><button class="ghost" id="ctSair" type="button">Sair</button><button class="ghost" id="ctBaixar" type="button">Baixar meus dados</button></div>
      <p class="note"><a href="privacidade.html" target="_blank" rel="noopener">Privacidade</a> · <a href="termos.html" target="_blank" rel="noopener">Termos de uso</a></p>
      <details><summary>Apagar minha conta</summary><div class="gb"><p>Apaga a conta e todos os seus treinos do servidor. Não dá para desfazer. Se quiser guardar algo, baixe os dados antes.</p>
        <label class="ql" for="ctConf">Para confirmar, digite APAGAR<input id="ctConf" autocomplete="off" autocapitalize="characters"></label>
        <button class="ghost perigo" id="ctApagar" type="button" disabled>Apagar minha conta</button></div></details></article>`;
  function contaLigar(){ const $1=id=>document.getElementById(id); $1("ctSair").onclick=()=>sair();
    $1("ctBaixar").onclick=()=>{ const b=new Blob([JSON.stringify({kora:1,conta:email,baixado:new Date().toISOString(),sessions:state.sessions,checkins:state.checkins,pf:state.pf,prefs:state.prefs,documentos:nuvem.tudo()},null,2)],{type:"application/json"}), a=document.createElement("a"); a.href=URL.createObjectURL(b); a.download="kora-meus-dados.json"; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),5000); };
    $1("ctConf").oninput=()=>{ $1("ctApagar").disabled=$1("ctConf").value.trim().toUpperCase()!=="APAGAR"; };
    $1("ctApagar").onclick=async()=>{ $1("ctApagar").disabled=true; setStatus("Apagando…"); const r=await sb.rpc("apagar_minha_conta"); if(r.error){ setStatus("Não consegui apagar agora. Tente de novo."); $1("ctApagar").disabled=false; return; } try{ localStorage.removeItem("kora-volta"); }catch(e){} sair(true); }; }
  /* "Achei um problema" e avaliação: vão para o banco, sem WhatsApp */
  async function relato(tipo,texto){ const r=await sb.from("relatos").insert({tipo,texto:texto.slice(0,4000),versao:APP_VERSION}); if(r.error) throw r.error; }
  if("serviceWorker" in navigator&&location.protocol==="https:") addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
  return {entrar,contaHtml,contaLigar,relato};
})();

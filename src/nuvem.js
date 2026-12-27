/* Kora web — dados na conta (Supabase), com a mesma interface do banco do claude.ai: collection().get / doc().set|update|delete.
   Academia tem sinal ruim: toda gravação entra antes numa fila neste aparelho e sai da fila só quando o servidor confirma.
   Sem internet, o app abre com a cópia guardada aqui. Cópia e fila levam o dono (uid): nunca passam de uma conta para outra. */
const NUVEM_CACHE="kora-cache", NUVEM_FILA="kora-fila";
function criarNuvem(sb,uid,o){
  o=o||{}; const ls=o.armazem||localStorage, avisar=o.avisar||(()=>{}), mudou=o.mudou||(()=>{}), prazo=o.prazo||4000;
  const ler=k=>{ try{ const v=JSON.parse(ls.getItem(k)||"null"); return v&&v.uid===uid?v.d:null; }catch(e){ return null; } };
  const gravar=(k,d)=>{ try{ ls.setItem(k,JSON.stringify({uid,d})); return true; }catch(e){ return false; } };
  let cache=ler(NUVEM_CACHE), fila=ler(NUVEM_FILA)||{}, saindo=null;
  /* falha de rede ou do servidor: tenta de novo depois. O resto (sem permissão, documento inválido) é erro de verdade */
  const passageiro=r=>!r.status||r.status===408||r.status===429||r.status>=500||r.status===401;
  const chamar=async f=>{ try{ return await f(); }catch(e){ return {error:e,status:0}; } };
  const aplicar=()=>{ const t=Object.assign({},cache||{}); Object.entries(fila).forEach(([id,x])=>{ if(x.v===null) delete t[id]; else t[id]=x.v; }); return t; };
  /* envia a fila em ordem; devolve {ok} ou {rede:true}; documento recusado sai da fila e fica em "recusados" */
  function enviar(){ if(saindo) return saindo; saindo=(async()=>{ const recusados={};
      for(;;){ const ids=Object.keys(fila); if(!ids.length) return {ok:true,recusados}; const id=ids[0], x=fila[id];
        const r=await chamar(()=>x.v===null?sb.from("docs").delete().eq("user_id",uid).eq("id",id):sb.from("docs").upsert({id,data:x.v},{onConflict:"user_id,id"}));
        if(r.error&&passageiro(r)) return {rede:true,recusados};
        if(r.error) recusados[id]=r.error; else { cache=cache||{}; if(x.v===null) delete cache[id]; else cache[id]=x.v; gravar(NUVEM_CACHE,cache); }
        /* mudou enquanto enviava? fica na fila com o valor novo */
        if(fila[id]===x){ delete fila[id]; gravar(NUVEM_FILA,fila); } } })().finally(()=>{ saindo=null; mudou(Object.keys(fila).length); }); return saindo; }
  async function por(id,v){ fila[id]={v}; const guardou=gravar(NUVEM_FILA,fila);
    /* sinal fraco: com o dado já guardado aqui, a tela não espera mais que alguns segundos; o envio segue por trás */
    const mandar=async()=>{ let r=await enviar(); if(!r.rede&&fila[id]) r=await enviar(); return r; };
    let t; const r=guardou?await Promise.race([mandar(),new Promise(k=>{ t=setTimeout(()=>k({rede:true,recusados:{}}),prazo); })]):await mandar(); clearTimeout(t);
    if(r.recusados[id]) throw r.recusados[id];
    if(r.rede){ if(!guardou) throw new Error("sem rede e sem espaço neste aparelho"); avisar("Sem internet: guardado neste aparelho. Envio quando a conexão voltar."); } }
  async function buscar(){ await enviar(); const novo={};
    for(let de=0;;de+=1000){ const r=await chamar(()=>sb.from("docs").select("id,data").eq("user_id",uid).order("id").range(de,de+999));
      if(r.error){ if(passageiro(r)&&cache) { avisar("Sem internet: mostrando a cópia deste aparelho."); return aplicar(); } throw r.error; }
      r.data.forEach(d=>{ novo[d.id]=d.data; }); if(r.data.length<1000) break; }
    cache=novo; gravar(NUVEM_CACHE,cache); return aplicar(); }
  const doc=id=>({ set:v=>por(id,JSON.parse(JSON.stringify(v))), delete:()=>por(id,null),
    update:v=>{ const a=aplicar()[id]; if(!a) return Promise.reject(new Error("documento não existe")); return por(id,Object.assign({},a,JSON.parse(JSON.stringify(v)))); } });
  return { collection:()=>({ doc, get:async()=>{ const t=await buscar(); return {docs:Object.entries(t).map(([id,v])=>({id,data:()=>v}))}; } }),
    enviar, pendentes:()=>Object.keys(fila).length, tudo:aplicar };
}
function limparAparelho(ls){ [NUVEM_CACHE,NUVEM_FILA,"kora-aceite","ficha-iniciante","ficha-iniciante-rascunho"].forEach(k=>{ try{ (ls||localStorage).removeItem(k); }catch(e){} }); }
if(typeof module!=="undefined") module.exports={criarNuvem,limparAparelho,NUVEM_CACHE,NUVEM_FILA};

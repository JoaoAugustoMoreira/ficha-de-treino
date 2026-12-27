/* Só para desenvolvimento (scripts/servir-web.mjs): imita o Supabase dentro do navegador, sem servidor e sem conta de verdade. Nunca vai para publico/. */
window.supabase={createClient(){ const K="falso", D=()=>JSON.parse(localStorage.getItem(K)||'{"u":{},"docs":{},"ok":{},"relatos":[]}'), G=d=>localStorage.setItem(K,JSON.stringify(d)), S="kora-sessao";
  const sess=()=>JSON.parse(localStorage.getItem(S)||"null"), fora=()=>window.FALSO_SEM_REDE?{error:{message:"Failed to fetch"},status:0}:null, r=(data,x)=>Object.assign({data,error:null,status:200},x);
  const ouv=[]; const entra=email=>{ const s={user:{id:"u-"+email,email}}; localStorage.setItem(S,JSON.stringify(s)); return r({session:s,user:s.user}); };
  const tab={ docs:{ select:(q)=>{ const id=sess().user.id, d=D().docs[id]||{}, l=Object.keys(d).sort().map(i=>({id:i,data:d[i]})); return r(l.slice(q.de,q.ate+1)); },
      upsert:(q)=>{ const d=D(), id=sess().user.id; (d.docs[id]=d.docs[id]||{})[q.v.id]=q.v.data; G(d); return r(null,{status:201}); }, delete:q=>{ const d=D(); delete (d.docs[sess().user.id]||{})[q.f.id]; G(d); return r(null); } },
    consentimentos:{ select:()=>r(D().ok[sess().user.id]?[{versao:"1"}]:[]), insert:()=>{ const d=D(); d.ok[sess().user.id]=1; G(d); return r(null); } },
    relatos:{ insert:q=>{ const d=D(); d.relatos.push(q.v); G(d); return r(null); } } };
  const cons=(t,op,v)=>{ const q={f:{},de:0,ate:999,v}; const o={eq:(k,x)=>{ q.f[k]=x; return o; },order:()=>o,range:(a,b)=>{ q.de=a; q.ate=b; return o; },then:(a,b)=>new Promise(k=>setTimeout(()=>k(fora()||tab[t][op](q)),20)).then(a,b)}; return o; };
  return { auth:{ getSession:async()=>r({session:sess()}), onAuthStateChange:f=>ouv.push(f), signOut:async()=>{ localStorage.removeItem(S); return r(null); },
      signUp:async c=>{ const d=D(); if(d.u[c.email]) return {data:{},error:{message:"User already registered"}}; d.u[c.email]=c.password; G(d); return entra(c.email); },
      signInWithPassword:async c=>D().u[c.email]===c.password?entra(c.email):{data:{},error:{message:"Invalid login credentials"}},
      resetPasswordForEmail:async()=>r({}), updateUser:async()=>r({}), signInWithOAuth:async()=>r({}) },
    from:t=>({select:()=>cons(t,"select"),insert:v=>cons(t,"insert",v),upsert:v=>cons(t,"upsert",v),delete:()=>cons(t,"delete")}),
    rpc:async()=>{ const d=D(), s=sess(); delete d.docs[s.user.id]; delete d.ok[s.user.id]; delete d.u[s.user.email]; G(d); return r(null); } }; }};

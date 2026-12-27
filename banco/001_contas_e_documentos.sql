-- Cada pessoa tem os mesmos documentos que o Kora já usava (perfil, prefs, s_<ts>, ck_<semana>, rascunho…)
create table public.docs (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null check (id ~ '^[A-Za-z0-9_-]{1,64}$'),
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 200000),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
-- Consentimento (LGPD): uma linha por versão aceita; ninguém edita
create table public.consentimentos (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  versao text not null check (length(versao) <= 20),
  maior_de_idade boolean not null check (maior_de_idade),
  termos boolean not null check (termos),
  dados_saude boolean not null check (dados_saude),
  aceito_em timestamptz not null default now(),
  primary key (user_id, versao)
);
-- "Achei um problema" e avaliação: a pessoa envia, só o dono do projeto lê (pelo painel)
create table public.relatos (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tipo text not null check (tipo in ('problema','avaliacao')),
  texto text not null check (length(texto) between 1 and 4000),
  versao text check (length(versao) <= 20),
  criado_em timestamptz not null default now()
);
create index relatos_user on public.relatos(user_id);

alter table public.docs enable row level security;
alter table public.consentimentos enable row level security;
alter table public.relatos enable row level security;

revoke all on public.docs, public.consentimentos, public.relatos from anon, authenticated;
grant select, delete on public.docs to authenticated;
grant insert (id, data), update (data) on public.docs to authenticated;
grant select on public.consentimentos to authenticated;
grant insert (versao, maior_de_idade, termos, dados_saude) on public.consentimentos to authenticated;
grant insert (tipo, texto, versao) on public.relatos to authenticated;

create policy "le os seus" on public.docs for select to authenticated using (user_id = (select auth.uid()));
create policy "apaga os seus" on public.docs for delete to authenticated using (user_id = (select auth.uid()));
-- sem consentimento registrado, nada é gravado
create policy "cria os seus" on public.docs for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select 1 from public.consentimentos c where c.user_id = (select auth.uid())));
create policy "edita os seus" on public.docs for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "le o seu" on public.consentimentos for select to authenticated using (user_id = (select auth.uid()));
create policy "registra o seu" on public.consentimentos for insert to authenticated with check (user_id = (select auth.uid()));
create policy "envia o seu" on public.relatos for insert to authenticated with check (user_id = (select auth.uid()));

create schema if not exists privado;
revoke all on schema privado from public, anon, authenticated;

-- data da última gravação e limite por conta (anos de treino cabem com folga)
create function privado.docs_antes() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' and (select count(*) from public.docs d where d.user_id = new.user_id) >= 5000 then
    raise exception 'limite de documentos por conta';
  end if;
  return new;
end $$;
create trigger docs_antes before insert or update on public.docs for each row execute function privado.docs_antes();

create function privado.relatos_antes() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.relatos r where r.user_id = new.user_id and r.criado_em > now() - interval '1 day') >= 10 then
    raise exception 'limite de relatos por dia';
  end if;
  return new;
end $$;
create trigger relatos_antes before insert on public.relatos for each row execute function privado.relatos_antes();
revoke all on function privado.docs_antes(), privado.relatos_antes() from public, anon, authenticated;

-- a pessoa apaga a própria conta; docs, consentimentos e relatos saem junto (on delete cascade)
create function public.apagar_minha_conta() returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sem login'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.apagar_minha_conta() from public, anon;
grant execute on function public.apagar_minha_conta() to authenticated;

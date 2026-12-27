-- o "salvar" do app é um upsert de (id, data): o PostgREST também escreve a coluna id no conflito
grant update (id) on public.docs to authenticated;

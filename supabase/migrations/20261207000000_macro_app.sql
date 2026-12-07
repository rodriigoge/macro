-- Macro: app access to the diário-fitness schema, plus the food list.
--
-- The Diário Fitness chat keeps writing through the Supabase connector
-- (postgres role, which bypasses RLS). The app signs in and reaches the same
-- tables through the Data API, limited by the policies below to the emails
-- listed in diario.donos. Add yours once, outside this file:
--   insert into diario.donos (email) values ('voce@exemplo.com');
-- and add "diario" to Settings > API > Exposed schemas.

/* Who may use the app */

create table if not exists diario.donos (
  email text primary key check (email = lower(email)),
  criado_em timestamptz not null default now()
);
alter table diario.donos enable row level security;

create or replace function diario.e_dono()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from diario.donos
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function diario.e_dono() from public, anon;
grant execute on function diario.e_dono() to authenticated;

/* Food list with household measures */

create table if not exists diario.alimentos (
  id bigint generated always as identity primary key,
  nome text not null unique,
  grupo text not null check (grupo in (
    'cereais', 'leguminosas', 'carnes', 'paes', 'leites', 'gorduras',
    'frutas', 'vegetais', 'suplementos', 'bebidas', 'fora_de_casa', 'outros'
  )),
  -- Substitution group in the nutritionist's plan (1 to 9), when it has one.
  grupo_plano smallint check (grupo_plano between 1 and 9),
  -- Values per 100 g (or 100 ml).
  kcal numeric not null check (kcal >= 0),
  carbo_g numeric not null default 0 check (carbo_g >= 0),
  proteina_g numeric not null default 0 check (proteina_g >= 0),
  gordura_g numeric not null default 0 check (gordura_g >= 0),
  fibra_g numeric check (fibra_g >= 0),
  -- Household measures: [{"nome": "col sopa cheia", "g": 25}, ...]
  medidas jsonb not null default '[]'::jsonb check (jsonb_typeof(medidas) = 'array'),
  fonte text not null default 'taco' check (fonte in ('taco', 'rotulo', 'estimativa', 'manual')),
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
alter table diario.alimentos enable row level security;

/* Policies: every diário table, full access for the owners only */

do $$
declare
  t text;
begin
  foreach t in array array[
    'refeicoes', 'favoritas', 'gasto_diario', 'atividades', 'series_treino',
    'glicose', 'medidas', 'alimentos'
  ] loop
    execute format('drop policy if exists macro_dono on diario.%I', t);
    execute format(
      'create policy macro_dono on diario.%I for all to authenticated
         using ((select diario.e_dono())) with check ((select diario.e_dono()))',
      t
    );
  end loop;
end $$;

drop policy if exists macro_dono_le_a_si on diario.donos;
create policy macro_dono_le_a_si on diario.donos for select to authenticated
  using (email = lower(coalesce((select auth.jwt()) ->> 'email', '')));

-- The daily summary runs with the caller's rights, so RLS applies to it too.
alter view diario.v_resumo_diario set (security_invoker = true);

grant usage on schema diario to authenticated;
grant select, insert, update, delete on all tables in schema diario to authenticated;
grant usage, select on all sequences in schema diario to authenticated;
revoke all on all tables in schema diario from anon;
revoke all on diario.donos from authenticated;
grant select on diario.donos to authenticated;

/* Seed: the portion table the chat already uses (TACO and labels).
   Each row gives the values of a reference portion; they are stored per 100 g. */

with dados (nome, grupo, grupo_plano, ref_g, kcal, c, p, g, fibra_100, medidas) as (
  values
  -- Cereais e tubérculos (cozidos)
  ('Arroz branco', 'cereais', 3, 100, 128, 28, 2.5, 0.2, 1.6, '[{"nome":"col sopa cheia","g":25},{"nome":"col de servir","g":45},{"nome":"escumadeira","g":100}]'),
  ('Arroz integral', 'cereais', 3, 25, 31, 6.5, 0.7, 0.3, 2.7, '[{"nome":"col sopa cheia","g":25},{"nome":"escumadeira","g":100}]'),
  ('Macarrão cozido', 'cereais', 3, 110, 165, 33, 5.5, 1, 1.5, '[{"nome":"pegador","g":110}]'),
  ('Batata inglesa cozida', 'cereais', 3, 130, 68, 15.5, 1.6, 0, 1.3, '[{"nome":"unidade média","g":130}]'),
  ('Batata-doce cozida', 'cereais', 3, 80, 62, 15, 0.5, 0, 2.2, '[{"nome":"pedaço médio","g":80}]'),
  ('Mandioca cozida', 'cereais', 3, 70, 88, 21, 0.4, 0.2, 1.6, '[{"nome":"col de servir","g":70}]'),
  ('Purê de batata', 'cereais', 3, 80, 80, 12, 1.5, 3, 1, '[{"nome":"col de servir","g":80}]'),
  ('Cuscuz de milho', 'cereais', 3, 100, 113, 25, 2.2, 0.7, 2.1, '[{"nome":"fatia média","g":100}]'),
  ('Tapioca (goma)', 'cereais', 3, 50, 120, 29, 0, 0, 0, '[{"nome":"tapioca média","g":50}]'),
  ('Farinha de mandioca', 'cereais', 3, 15, 54, 13, 0.2, 0, 6.4, '[{"nome":"col sopa","g":15}]'),
  -- Leguminosas
  ('Feijão com caldo', 'leguminosas', 4, 140, 107, 19, 6.7, 0.7, 5, '[{"nome":"concha média","g":140},{"nome":"col sopa","g":25}]'),
  ('Lentilha cozida', 'leguminosas', 4, 120, 112, 20, 7.6, 0.6, 7.9, '[{"nome":"concha média","g":120}]'),
  ('Grão-de-bico cozido', 'leguminosas', 4, 80, 130, 22, 7, 2, 7.6, '[{"nome":"col sopa","g":20}]'),
  -- Carnes e ovos (sem fritura)
  ('Peito de frango grelhado', 'carnes', 5, 100, 159, 0, 32, 2.5, null, '[{"nome":"filé médio","g":120}]'),
  ('Sobrecoxa sem pele assada', 'carnes', 5, 100, 233, 0, 29, 12, null, '[{"nome":"unidade","g":100}]'),
  ('Bife de patinho grelhado', 'carnes', 5, 100, 219, 0, 36, 7, null, '[{"nome":"bife médio","g":100}]'),
  ('Carne moída refogada', 'carnes', 5, 60, 127, 0, 16, 7, null, '[{"nome":"col de servir","g":60}]'),
  ('Carne assada (lagarto)', 'carnes', 5, 80, 150, 0, 26, 5, null, '[{"nome":"fatia média","g":80}]'),
  ('Tilápia ou pescada grelhada', 'carnes', 5, 120, 154, 0, 31, 3, null, '[{"nome":"filé","g":120}]'),
  ('Salmão grelhado', 'carnes', 5, 120, 250, 0, 28, 15, null, '[{"nome":"porção","g":120}]'),
  ('Atum em água (drenado)', 'carnes', 5, 60, 70, 0, 16, 0.6, null, '[{"nome":"lata pequena","g":60}]'),
  ('Ovo cozido', 'carnes', 5, 50, 73, 0.3, 6.6, 4.8, null, '[{"nome":"unidade","g":50}]'),
  ('Omelete (2 ovos, pouco óleo)', 'carnes', 5, 110, 190, 1, 13, 15, null, '[{"nome":"omelete","g":110}]'),
  ('Hambúrguer de peru', 'carnes', 5, 56, 100, 2, 9, 6, null, '[{"nome":"unidade","g":56}]'),
  -- Pães e biscoitos
  ('Pão integral de forma', 'paes', 6, 25, 63, 12, 2.4, 0.9, 6.9, '[{"nome":"fatia","g":25}]'),
  ('Pão de forma comum', 'paes', 6, 25, 67, 12.5, 2.3, 0.8, 2.3, '[{"nome":"fatia","g":25}]'),
  ('Pão francês', 'paes', 6, 50, 150, 29, 4, 1.5, 2.3, '[{"nome":"unidade","g":50}]'),
  ('Pão de queijo', 'paes', 6, 40, 145, 14, 2, 10, 0.6, '[{"nome":"unidade média","g":40}]'),
  ('Bisnaguinha', 'paes', 6, 20, 60, 10, 2, 1.2, 2, '[{"nome":"unidade","g":20}]'),
  ('Torrada integral', 'paes', 6, 10, 40, 7, 1.3, 0.6, 7, '[{"nome":"unidade","g":10}]'),
  ('Bolacha água e sal', 'paes', 6, 6, 26, 4, 0.6, 0.8, 2.5, '[{"nome":"unidade","g":6}]'),
  ('Biscoito integral Pit Stop', 'paes', 6, 27, 120, 18, 2.5, 4, 3.7, '[{"nome":"pacote individual","g":27}]'),
  ('Aveia em flocos', 'paes', 6, 10, 39, 6.7, 1.4, 0.8, 9.1, '[{"nome":"col sopa","g":10}]'),
  -- Leites e derivados
  ('Leite integral', 'leites', 7, 200, 120, 9.6, 6.2, 6.4, null, '[{"nome":"copo (200 ml)","g":200}]'),
  ('Leite desnatado', 'leites', 7, 200, 70, 10, 6.6, 0.2, null, '[{"nome":"copo (200 ml)","g":200}]'),
  ('Iogurte natural integral', 'leites', 7, 170, 105, 8, 6, 5.5, null, '[{"nome":"pote","g":170}]'),
  ('Queijo mussarela', 'leites', 7, 20, 66, 0.6, 4.5, 5, null, '[{"nome":"fatia","g":20}]'),
  ('Queijo minas frescal', 'leites', 7, 50, 132, 1.6, 8.7, 10, null, '[{"nome":"fatia média","g":50}]'),
  ('Requeijão light', 'leites', 7, 15, 27, 0.6, 1.6, 2, null, '[{"nome":"col sopa","g":15},{"nome":"col chá","g":5}]'),
  -- Gorduras e oleaginosas
  ('Azeite', 'gorduras', null, 8, 72, 0, 0, 8, null, '[{"nome":"col sopa","g":8}]'),
  ('Margarina (Becel)', 'gorduras', null, 5, 25, 0, 0, 2.8, null, '[{"nome":"ponta de faca","g":5}]'),
  ('Óleo de preparo', 'gorduras', null, 5, 45, 0, 0, 5, null, '[{"nome":"refeição caseira","g":5},{"nome":"prato de restaurante","g":10}]'),
  ('Castanha-do-pará', 'gorduras', 9, 12, 77, 1.8, 1.7, 7.6, 7.9, '[{"nome":"unidade","g":4}]'),
  ('Nozes', 'gorduras', 9, 12, 79, 1.7, 1.7, 7.8, 6.7, '[{"nome":"noz inteira","g":4}]'),
  ('Amêndoas', 'gorduras', 9, 4, 23, 0.8, 0.8, 2, 12, '[{"nome":"unidade","g":1.3}]'),
  -- Frutas
  ('Banana prata', 'frutas', 8, 70, 69, 18, 0.9, 0, 2, '[{"nome":"unidade","g":70}]'),
  ('Banana nanica', 'frutas', 8, 50, 46, 12, 0.7, 0, 1.9, '[{"nome":"½ unidade média","g":50},{"nome":"unidade média","g":100}]'),
  ('Maçã', 'frutas', 8, 130, 73, 20, 0.4, 0, 1.3, '[{"nome":"unidade média","g":130}]'),
  ('Pera', 'frutas', 8, 130, 69, 18, 0.8, 0, 3, '[{"nome":"unidade média","g":130}]'),
  ('Laranja pera', 'frutas', 8, 140, 52, 13, 1.3, 0, 0.8, '[{"nome":"unidade","g":140}]'),
  ('Mexerica', 'frutas', 8, 135, 51, 13, 1.1, 0, 0.9, '[{"nome":"unidade","g":135}]'),
  ('Mamão papaia', 'frutas', 8, 120, 48, 12.5, 0.6, 0, 1, '[{"nome":"fatia","g":120}]'),
  ('Abacaxi', 'frutas', 8, 150, 72, 19, 1.3, 0, 1, '[{"nome":"fatia","g":75}]'),
  ('Melancia', 'frutas', 8, 200, 66, 16, 1.8, 0, 0.1, '[{"nome":"fatia grande","g":200}]'),
  ('Melão', 'frutas', 8, 180, 52, 13, 1.3, 0, 0.3, '[{"nome":"fatia média","g":90}]'),
  ('Morango', 'frutas', 8, 145, 43, 10, 1.3, 0.4, 1.7, '[{"nome":"unidade média","g":12}]'),
  ('Uva', 'frutas', 8, 75, 40, 10, 0.5, 0, 0.9, '[{"nome":"bago","g":5}]'),
  ('Goiaba', 'frutas', 8, 150, 81, 19, 1.7, 0.6, 6.2, '[{"nome":"unidade","g":150}]'),
  ('Manga', 'frutas', 8, 140, 90, 23, 0.6, 0.3, 1.6, '[{"nome":"½ manga rosa ou 1 espada","g":140}]'),
  ('Abacate', 'frutas', 8, 60, 58, 3.6, 0.7, 5, 6.3, '[{"nome":"col sopa","g":15}]'),
  -- Vegetais
  ('Folhas cruas (alface, rúcula, agrião)', 'vegetais', 1, 50, 8, 1.2, 0.8, 0, 2, '[{"nome":"prato raso","g":50}]'),
  ('Tomate', 'vegetais', 1, 60, 9, 2, 0.5, 0, 1.2, '[{"nome":"fatia","g":15}]'),
  ('Legumes cozidos variados', 'vegetais', 2, 25, 8, 1.6, 0.4, 0, 2.5, '[{"nome":"col sopa","g":25}]'),
  ('Cenoura, beterraba ou abóbora cozida', 'vegetais', 2, 25, 10, 2.3, 0.2, 0, 2.6, '[{"nome":"col sopa","g":25}]'),
  ('Brócolis cozido', 'vegetais', 2, 25, 6, 1, 0.5, 0, 3.4, '[{"nome":"col sopa","g":25}]'),
  -- Suplementos
  ('Whey Max Titanium', 'suplementos', null, 30, 120, 4, 21, 2, null, '[{"nome":"scoop","g":30}]'),
  ('Creatina Probiótica', 'suplementos', null, 3, 0, 0, 0, 0, null, '[{"nome":"scoop","g":3}]'),
  ('Barra de proteína', 'suplementos', null, 45, 180, 16, 14, 8, null, '[{"nome":"barra","g":45}]'),
  -- Bebidas (100 ml contam como 100 g)
  ('Café sem açúcar', 'bebidas', null, 50, 2, 0, 0, 0, null, '[{"nome":"xícara (50 ml)","g":50},{"nome":"copo (200 ml)","g":200}]'),
  ('Refrigerante zero', 'bebidas', null, 350, 1, 0, 0, 0, null, '[{"nome":"lata (350 ml)","g":350}]'),
  ('Cerveja comum', 'bebidas', null, 350, 150, 12, 1, 0, null, '[{"nome":"lata (350 ml)","g":350}]'),
  -- Fora de casa (estimativas amplas)
  ('Pizza de mussarela', 'fora_de_casa', null, 110, 280, 30, 12, 12, null, '[{"nome":"fatia média","g":110}]'),
  ('Hambúrguer de lanchonete', 'fora_de_casa', null, 300, 600, 40, 35, 32, null, '[{"nome":"sanduíche","g":300}]'),
  ('Batata frita', 'fora_de_casa', null, 130, 360, 45, 4, 17, null, '[{"nome":"porção média","g":130}]'),
  ('Coxinha', 'fora_de_casa', null, 80, 230, 25, 8, 11, null, '[{"nome":"unidade média","g":80}]'),
  ('Prato feito (arroz, feijão, bife, salada, fritas)', 'fora_de_casa', null, 600, 900, 100, 45, 35, null, '[{"nome":"prato","g":600}]')
)
insert into diario.alimentos (nome, grupo, grupo_plano, kcal, carbo_g, proteina_g, gordura_g, fibra_g, medidas, fonte)
select nome, grupo, grupo_plano,
       round(kcal * 100.0 / ref_g, 1),
       round(c * 100.0 / ref_g, 2),
       round(p * 100.0 / ref_g, 2),
       round(g * 100.0 / ref_g, 2),
       fibra_100,
       medidas::jsonb,
       case when grupo in ('fora_de_casa') or nome = 'Barra de proteína' then 'estimativa'
            when grupo = 'suplementos' then 'rotulo' else 'taco' end
from dados
on conflict (nome) do nothing;

-- Foods and household measures from the nutritionist's plan of 14/01/2026.
-- Values come from TACO where it has the food and from typical labels
-- otherwise (fonte 'estimativa' or 'rotulo'): adjust them to the brand you buy.

with dados (nome, grupo, grupo_plano, ref_g, kcal, c, p, g, fibra_100, medidas, fonte) as (
  values
  ('Pão francês integral', 'paes', 6, 50, 130, 24, 5, 1.5, 5, '[{"nome":"unidade","g":50}]', 'estimativa'),
  ('Pão integral zero açúcar', 'paes', 6, 25, 60, 10, 3, 1, 6, '[{"nome":"fatia","g":25}]', 'rotulo'),
  ('Farelo de aveia', 'paes', 6, 100, 246, 66, 17, 7, 15, '[{"nome":"col sopa","g":8}]', 'taco'),
  ('Achocolatado diet', 'outros', null, 10, 33, 5.5, 1.2, 0.4, null, '[{"nome":"col sobremesa","g":8}]', 'rotulo'),
  ('Frutas vermelhas congeladas', 'frutas', 8, 50, 25, 6, 0.5, 0.2, 5, '[{"nome":"½ xícara","g":50}]', 'estimativa'),
  ('Semente de chia', 'gorduras', null, 10, 49, 4.2, 1.7, 3.1, 34, '[{"nome":"col sopa","g":10},{"nome":"col chá","g":4}]', 'estimativa'),
  ('YoPRO (bebida 250 ml)', 'leites', 7, 250, 125, 13, 15, 1.5, null, '[{"nome":"unidade","g":250}]', 'rotulo'),
  ('True Whey Protein', 'suplementos', null, 30, 117, 3, 23, 1.6, null, '[{"nome":"dose","g":30},{"nome":"½ dose","g":15}]', 'rotulo'),
  ('Pasta de amendoim integral', 'gorduras', 9, 15, 90, 3, 4, 7.5, 8, '[{"nome":"col sopa","g":15}]', 'rotulo'),
  ('Cenoura crua ralada', 'vegetais', 1, 100, 34, 7.7, 1.3, 0.2, 3.2, '[{"nome":"col sopa","g":12}]', 'taco'),
  ('Abobrinha cozida', 'vegetais', 2, 100, 15, 3, 1, 0.2, 1.6, '[{"nome":"col de servir","g":50}]', 'taco'),
  ('Mandioquinha cozida', 'cereais', 3, 100, 80, 19, 0.9, 0.2, 2.4, '[{"nome":"col sopa","g":25}]', 'taco'),
  ('Geleia 100% fruta', 'outros', null, 100, 180, 45, 0.5, 0, 1, '[{"nome":"col sopa","g":20},{"nome":"½ col sopa","g":10}]', 'estimativa'),
  ('Farinha de linhaça dourada', 'gorduras', null, 100, 495, 43, 14, 32, 33.5, '[{"nome":"col sopa","g":10}]', 'taco'),
  ('Semente de abóbora', 'gorduras', 9, 100, 559, 11, 30, 49, 6, '[{"nome":"col sopa","g":10}]', 'estimativa'),
  ('Suco de maracujá (polpa)', 'bebidas', null, 100, 42, 10, 0.8, 0.2, null, '[{"nome":"100 ml","g":100}]', 'estimativa'),
  ('Suco de uva integral', 'bebidas', null, 100, 60, 15, 0.3, 0, null, '[{"nome":"100 ml","g":100}]', 'rotulo'),
  ('Peito de frango desfiado', 'carnes', 5, 100, 163, 0, 31, 3.2, null, '[{"nome":"col sopa","g":20}]', 'taco')
)
insert into diario.alimentos (nome, grupo, grupo_plano, kcal, carbo_g, proteina_g, gordura_g, fibra_g, medidas, fonte)
select nome, grupo, grupo_plano,
       round(kcal * 100.0 / ref_g, 1),
       round(c * 100.0 / ref_g, 2),
       round(p * 100.0 / ref_g, 2),
       round(g * 100.0 / ref_g, 2),
       fibra_100,
       medidas::jsonb,
       fonte
from dados
on conflict (nome) do nothing;

-- Measures the plan uses on foods the list already has.
with extra (nome, medida) as (
  values
  ('Leite desnatado', '{"nome":"copo de requeijão (240 ml)","g":240}'),
  ('Queijo minas frescal', '{"nome":"fatia fina","g":20}'),
  ('Tapioca (goma)', '{"nome":"col sopa","g":15}'),
  ('Azeite', '{"nome":"col chá","g":3}'),
  ('Peito de frango grelhado', '{"nome":"filé do plano (140 g)","g":140}'),
  ('Tilápia ou pescada grelhada', '{"nome":"porção do plano (120 g)","g":120}'),
  ('Legumes cozidos variados', '{"nome":"col de servir","g":50}'),
  ('Tomate', '{"nome":"unidade média","g":100}')
)
update diario.alimentos a
set medidas = a.medidas || jsonb_build_array(e.medida::jsonb)
from extra e
where a.nome = e.nome
  and not a.medidas @> jsonb_build_array(jsonb_build_object('nome', (e.medida::jsonb) ->> 'nome'));

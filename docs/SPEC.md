# Macro — especificação (rascunho v0.1)

App pessoal de **calorias e macros**: registra refeições escolhendo alimentos de uma lista com medidas caseiras (colher, concha, fatia, unidade…), calcula kcal e macros, e compara com o gasto do dia vindo do Zepp e dos treinos. É o "Diário Fitness" em forma de app — tudo que o chat faz, **menos a análise por foto**. Irmão do Ritmo, Contta e Halter: mesma stack, mesma organização de código.

## Decisões fechadas

| Tema | Decisão |
| --- | --- |
| Nome | **Macro** |
| Escopo | Refeições (lista de alimentos + medidas caseiras), gasto do dia (Zepp/estimativa), treinos, peso, resumo do dia e da semana, calendário de dias registrados |
| Fora do escopo | Análise por foto; insulina (dose, cálculo ou registro — fica com a endocrinologista) |
| Backend | **Projeto Supabase `diario-fitness`**, schema `diario`: o app e o chat leem e gravam as mesmas tabelas. Registro feito no chat aparece no app e vice-versa |
| Acesso | Login (Google ou e-mail) nesse projeto + RLS liberando só a sua conta. O chat continua gravando pelo conector |
| Número principal | **Saldo do dia** = consumido − gasto (ex.: −517 kcal), com consumido e gasto embaixo |
| Direção visual | **Pastel quente** (ref. 04): card de resumo colorido, refeições em cards de tons pastel |
| Tema | Claro e **escuro**, seguindo o do celular (`userInterfaceStyle: automatic`, como o Halter). No escuro: fundo #151412, card de resumo continua pêssego, refeições em tons escuros da mesma cor |
| Dias registrados | Faixa da semana e calendário do mês com marca nos dias que têm refeições (e, à parte, nos dias com gasto do Zepp) |

## O que já existe no banco (06/12/2026)

`diario.refeicoes` 84 · `gasto_diario` 13 · `atividades` 9 · `medidas` 3 · `glicose` 12 · `favoritas` 0 · view `v_resumo_diario`. Registros desde 22/11/2026.

## Lista de alimentos (novo)

Tabela nova `diario.alimentos`, semeada com a tabela de porções do diário (base TACO + rótulos já usados):

| Campo | Exemplo |
| --- | --- |
| nome | Arroz branco cozido |
| grupo | cereais · leguminosas · carnes · paes · leites · gorduras · frutas · vegetais · suplementos · bebidas · fora_de_casa |
| medidas (jsonb) | `[{"nome":"col sopa cheia","g":25},{"nome":"escumadeira","g":100}]` |
| por 100 g | kcal, carbo, proteína, gordura, fibra |
| grupo do plano | substituição da nutri (Grupo 1–9) |
| favorito / usado em | ordenação por mais usados |

Cálculo: `quantidade × g da medida ÷ 100 × valor por 100 g`. Ex.: 4 col sopa de arroz = 4 × 25 g = 100 g → 128 kcal, 28 g C. A tela mostra o total ao vivo enquanto escolhe a quantidade (½, 1, 1½, 2… e campo livre em gramas).

Alimento fora da lista: criar na hora (nome, medida, valores do rótulo) e ele entra na lista.

Cada refeição salva grava `itens` no mesmo formato que o chat já usa (`item, porcao, kcal, c, p, g`), então o histórico continua igual.

## Telas

1. **Login** (padrão Ritmo).
2. **Hoje** — faixa da semana no topo com marca nos dias registrados; card de resumo pastel com **saldo**, consumido, gasto (Zepp ou "estimativa"), anel de % do gasto; barras de proteína, carbo e gordura contra as metas; lista de refeições do dia (café, lanche, almoço…) com kcal e carbo contra a meta da nutri; refeição faltando aparece como "+ registrar"; aviso de whey depois das 10h45 se não houver suplemento.
3. **Registrar refeição** — tipo (pelo horário), busca na lista de alimentos, filtros por grupo, recentes e favoritas; cada item com medida caseira + quantidade; total da refeição e carbo × meta da refeição; salvar como favorita.
4. **Escolher alimento** — medida (colher, concha, fatia, unidade, g) e quantidade com o cálculo ao vivo.
5. **Gasto do dia** — calorias ativas, repouso, total e passos do Zepp (digitados), dia completo ou parcial; treinos do dia (musculação, pilates, corrida) com estimativa quando não houver dado.
6. **Calendário** — mês com os dias registrados, saldo de cada dia por cor; tocar abre o dia.
7. **Semana** — saldo médio, média de proteína, dias registrados, treinos feitos e tendência do peso.
8. **Perfil** — metas (proteína, faixa de kcal, carbo por refeição), TMB, peso/medidas, lista de alimentos (editar), sair.

## Regras vindas do diário

- Tipo da refeição pelo horário: antes de 9h café · 9h–11h30 lanche da manhã · 11h30–14h30 almoço · 14h30–18h lanche da tarde · 18h–21h30 jantar · depois ceia.
- Meta de carbo por refeição (plano da nutri): café ~48 · lanche manhã ~29 · almoço ~51 · lanche tarde ~16 · jantar ~52 · ceia ~75.
- Metas do dia: proteína ≥ 130 g (ideal 150–170), gordura ~60–80 g, fibras ≥ 30 g, consumo nunca abaixo de ~1.900 kcal, alvo = gasto − 300 a 500.
- Saldo abaixo de −1.000 kcal ou proteína muito baixa → aviso calmo (risco de hipo e de perder massa magra com DM1).
- Gasto: o total do Zepp já inclui os treinos. Sem Zepp: TMB (1.920) × 1,3 + treinos, marcado como estimativa.

## Stack (igual a Ritmo/Contta/Halter)

Expo SDK 57 (development build) · React Native 0.86 · TypeScript · Expo Router com rotas protegidas · Supabase (Auth + Postgres + RLS) · Google Sign-In nativo · react-native-svg · expo-sqlite (lista de alimentos offline) · expo-haptics · EAS Build/Update · Jest + RNTL.

## Pendências

- Total de carbo do plano: as refeições somam ~271 g, a folha diz 367 g.
- Login no projeto diario-fitness é outro projeto de Auth: a conta Google é a mesma, mas o login não é compartilhado com Ritmo/Contta/Halter.

## Referências e layout

- Referências: [docs/references](references/).
- Layout v1 (canvas, mesmo formato do Halter): https://claude.ai/artifact/8VXSTpbBcwPeFpU7sH4Ysp

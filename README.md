# Macro

Diário de consumo × gasto calórico (Expo + Supabase), na mesma base do chat Diário Fitness (schema `diario`).

<table>
  <tr>
    <td><img src="docs/screenshots/hoje.png" alt="Hoje com o saldo do dia, macros e refeições por cor" width="240"></td>
    <td><img src="docs/screenshots/registrar.png" alt="Registrar refeição com busca, alimentos recentes e total" width="240"></td>
    <td><img src="docs/screenshots/alimento.png" alt="Escolher alimento, medida caseira e quantidade" width="240"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/gasto.png" alt="Gasto do dia com dados do Zepp e treinos" width="240"></td>
    <td><img src="docs/screenshots/calendario.png" alt="Calendário do mês com os dias coloridos pelo saldo" width="240"></td>
    <td><img src="docs/screenshots/semana.png" alt="Semana com saldo médio, treinos e peso" width="240"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/hoje-escuro.png" alt="Hoje no modo escuro" width="240"></td>
  </tr>
</table>

<sub>Telas do protótipo de layout.</sub>

Layout de referência: [Macro — Layout v1](https://claude.ai/artifact/8VXSTpbBcwPeFpU7sH4Ysp). Especificação: [docs/SPEC.md](docs/SPEC.md).

## Setup

1. `npm install` e copie `.env.example` para `.env`.
2. Supabase (projeto diario-fitness): adicione `diario` em Settings > API > Exposed schemas.
3. Aplique `supabase/migrations/20261207000000_macro_app.sql`.
4. Insira seu e-mail em `diario.donos` (fora do repositório).
5. Ative o provider Google em Auth.
6. `eas init` para o projectId; depois `npx expo run:android`.

Testes: `npm test` · tipos: `npx tsc --noEmit` · lint: `npm run lint`.

# Macro

Diário de consumo × gasto calórico (Expo + Supabase), na mesma base do chat Diário Fitness (schema `diario`).

## Setup

1. `npm install` e copie `.env.example` para `.env`.
2. Supabase (projeto diario-fitness): adicione `diario` em Settings > API > Exposed schemas.
3. Aplique `supabase/migrations/20261207000000_macro_app.sql`.
4. Insira seu e-mail em `diario.donos` (fora do repositório).
5. Ative o provider Google em Auth.
6. `eas init` para o projectId; depois `npx expo run:android`.

Testes: `npm test` · tipos: `npx tsc --noEmit` · lint: `npm run lint`.

// Written by hand from the diário-fitness schema (`diario`) and
// supabase/migrations. Keep in sync with the database, or regenerate with the
// Supabase CLI or MCP. Numeric columns may arrive as strings: read them with
// Number().

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type Table<Row, Required extends keyof Row> = {
  Row: Row;
  Insert: Partial<Row> & Pick<Row, Required>;
  Update: Partial<Row>;
  Relationships: [];
};

type Num = number | string;

export type RefeicaoRow = {
  id: number;
  data: string;
  hora: string | null;
  tipo: string;
  descricao: string;
  itens: Json;
  kcal: Num;
  carbo_g: Num;
  proteina_g: Num;
  gordura_g: Num;
  fibra_g: Num | null;
  fonte: string | null;
  confianca: string | null;
  observacoes: string | null;
  criado_em: string;
};

export type FavoritaRow = {
  id: number;
  nome: string;
  tipo: string | null;
  descricao: string;
  itens: Json;
  kcal: Num;
  carbo_g: Num;
  proteina_g: Num;
  gordura_g: Num;
  fibra_g: Num | null;
  criado_em: string;
};

export type GastoDiarioRow = {
  data: string;
  kcal_ativas: Num | null;
  kcal_repouso: Num | null;
  kcal_total: Num;
  passos: number | null;
  fonte: string;
  dia_completo: boolean;
  observacoes: string | null;
  atualizado_em: string;
};

export type AtividadeRow = {
  id: number;
  data: string;
  tipo: string;
  duracao_min: number | null;
  kcal: Num | null;
  distancia_km: Num | null;
  pace: string | null;
  fc_media: number | null;
  fonte: string | null;
  observacoes: string | null;
  criado_em: string;
};

export type MedidaRow = {
  id: number;
  data: string;
  peso_kg: Num | null;
  gordura_pct: Num | null;
  massa_magra_kg: Num | null;
  abdomen_cm: Num | null;
  fonte: string | null;
  observacoes: string | null;
  criado_em: string;
};

export type AlimentoRow = {
  id: number;
  nome: string;
  grupo: string;
  grupo_plano: number | null;
  kcal: Num;
  carbo_g: Num;
  proteina_g: Num;
  gordura_g: Num;
  fibra_g: Num | null;
  medidas: Json;
  fonte: string;
  ativo: boolean;
  criado_em: string;
};

export type DonoRow = { email: string; criado_em: string };

export type ResumoDiarioRow = {
  data: string;
  kcal_consumidas: Num;
  carbo_g: Num;
  proteina_g: Num;
  gordura_g: Num;
  fibra_g: Num | null;
  refeicoes: number;
  tomou_suplemento: boolean;
  kcal_gastas: Num | null;
  fonte_gasto: string | null;
  dia_completo: boolean | null;
  saldo: Num | null;
};

export type Database = {
  diario: {
    Tables: {
      refeicoes: Table<RefeicaoRow, 'tipo' | 'descricao'>;
      favoritas: Table<
        FavoritaRow,
        'nome' | 'descricao' | 'kcal' | 'carbo_g' | 'proteina_g' | 'gordura_g'
      >;
      gasto_diario: Table<GastoDiarioRow, 'data' | 'kcal_total' | 'fonte'>;
      atividades: Table<AtividadeRow, 'data' | 'tipo'>;
      medidas: Table<MedidaRow, 'data'>;
      alimentos: Table<AlimentoRow, 'nome' | 'grupo' | 'kcal'>;
      donos: Table<DonoRow, 'email'>;
    };
    Views: {
      v_resumo_diario: { Row: ResumoDiarioRow; Relationships: [] };
    };
    Functions: {
      e_dono: { Args: Record<string, never>; Returns: boolean };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

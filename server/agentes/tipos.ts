export type Modo = "ia" | "local";

export type Entidade = {
  id: string;
  tipo: string;
  nome: string;
  versao: number;
  campos: Record<string, string>;
};

export type Passo = {
  type: string;
  id?: string;
  name?: string;
  arguments?: Record<string, unknown>;
  content?: Array<{
    type?: string;
    text?: string;
    annotations?: Array<{ type?: string; url?: string; title?: string; [key: string]: unknown }>;
    [key: string]: unknown;
  }>;
  [key: string]: unknown;
};

export type Resposta = { id: string; steps: Passo[]; output_text?: string };

export type Pedido = {
  model: string;
  input: unknown;
  system_instruction?: string;
  tools?: unknown[];
  previous_interaction_id?: string;
  generation_config?: Record<string, unknown>;
  response_format?: unknown;
  store?: boolean;
};

export type Cliente = (pedido: Pedido) => Promise<Resposta>;

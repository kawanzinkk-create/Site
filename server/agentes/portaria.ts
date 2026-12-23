// Única porta de saída para a IA. Nenhum outro arquivo chama o modelo.
import type { Cliente, Pedido, Resposta } from "./tipos.ts";

export type Falha =
  | { tipo: "limite_dia" }
  | { tipo: "limite_minuto" | "transitorio"; esperarMs: number }
  | { tipo: "fatal" };

export function classificarFalha(erro: unknown): Falha {
  const e = erro as { status?: number; statusCode?: number; message?: string; body?: unknown };
  const status = e?.status ?? e?.statusCode;
  const corpo = typeof e?.body === "string" ? e.body : JSON.stringify(e?.body ?? "");
  const texto = `${e?.message ?? ""} ${corpo}`;

  if (status === 429) {
    if (/per[_ ]?day|daily[_ ]?quota/i.test(texto)) return { tipo: "limite_dia" };
    const m = texto.match(/retry(?:Delay|\s+in)\W*(\d+(?:\.\d+)?)\s*s/i);
    if (!m && /exceeded your current quota|check your plan and billing details/i.test(texto)) {
      return { tipo: "limite_dia" };
    }
    const esperarMs = m ? Math.ceil(Number(m[1]) * 1000) : 30_000;
    if (esperarMs > 120_000) return { tipo: "limite_dia" };
    return { tipo: "limite_minuto", esperarMs };
  }
  if (status === 500 || status === 503) return { tipo: "transitorio", esperarMs: 2_000 };
  return { tipo: "fatal" };
}

// A cota diária zera à meia-noite do Pacífico (erra 1h nas 2 noites de troca de horário).
export function msAteMeiaNoitePacifico(agora: Date): number {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    hourCycle: "h23",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(agora);
  const v = (t: string) => Number(partes.find((p) => p.type === t)?.value);
  return (86_400 - (v("hour") * 3600 + v("minute") * 60 + v("second"))) * 1000;
}

export class IaIndisponivel extends Error {
  motivo: "limite_dia" | "limite_minuto" | "transitorio" | "orcamento";
  constructor(motivo: "limite_dia" | "limite_minuto" | "transitorio" | "orcamento") {
    super(`IA indisponível: ${motivo}`);
    this.motivo = motivo;
  }
}

export type OpcoesPortaria = {
  maxTentativas?: number;
  esperar?: (ms: number) => Promise<void>;
  agora?: () => Date;
  aoRepetir?: (falha: Falha, tentativa: number) => void;
};

export function criarPortaria(cliente: Cliente, opcoes: OpcoesPortaria = {}): Cliente {
  const maxTentativas = opcoes.maxTentativas ?? 3;
  const esperar = opcoes.esperar ?? ((ms) => new Promise<void>((ok) => setTimeout(ok, ms)));
  const agora = opcoes.agora ?? (() => new Date());
  let bloqueadoAte = 0;

  return async (pedido: Pedido): Promise<Resposta> => {
    if (agora().getTime() < bloqueadoAte) throw new IaIndisponivel("limite_dia");

    for (let tentativa = 1; ; tentativa++) {
      try {
        return await cliente(pedido);
      } catch (erro) {
        const falha = classificarFalha(erro);
        if (falha.tipo === "fatal") throw erro;
        if (falha.tipo === "limite_dia") {
          bloqueadoAte = agora().getTime() + msAteMeiaNoitePacifico(agora());
          throw new IaIndisponivel("limite_dia");
        }
        if (tentativa >= maxTentativas) throw new IaIndisponivel(falha.tipo);
        opcoes.aoRepetir?.(falha, tentativa);
        await esperar(falha.esperarMs); // espera real pedida pela API, não é encenação
      }
    }
  };
}

// Teto de chamadas para uma orquestração inteira, somando todos os agentes.
export function comOrcamento(chamar: Cliente, maximo: number): Cliente {
  let usadas = 0;
  return async (pedido) => {
    if (usadas >= maximo) throw new IaIndisponivel("orcamento");
    usadas++;
    return chamar(pedido);
  };
}

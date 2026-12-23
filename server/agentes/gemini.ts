// Única porta física para ai.interactions.create em todo o servidor.
// Retentativas automáticas do SDK estão desligadas (attempts: 1): só a portaria decide.
import { GoogleGenAI } from "@google/genai";
import { criarPortaria } from "./portaria.ts";
import type { Cliente, Pedido, Resposta } from "./tipos.ts";

export function criarClienteGemini(apiKey: string | undefined): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      retryOptions: { attempts: 1 },
    },
  });
}

const ai = criarClienteGemini(process.env.GEMINI_API_KEY);
const portariasPorCliente = new WeakMap<object, Cliente>();

export function obterPortariaParaCliente(aiClient: GoogleGenAI): Cliente {
  let portaria = portariasPorCliente.get(aiClient as object);
  if (!portaria) {
    const clienteBruto: Cliente = async (pedido) =>
      (await aiClient.interactions.create(pedido as never)) as unknown as Resposta;
    portaria = criarPortaria(clienteBruto);
    portariasPorCliente.set(aiClient as object, portaria);
  }
  return portaria;
}

export async function chamarGeminiPelaPortaria(
  aiClient: GoogleGenAI | null | undefined,
  pedido: Pedido
): Promise<Resposta> {
  const alvo = aiClient ?? ai;
  const portaria = obterPortariaParaCliente(alvo);
  return portaria(pedido);
}

export const chamarIA: Cliente = obterPortariaParaCliente(ai);

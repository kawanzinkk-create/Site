// Fase 0: descobre o que a SUA chave realmente aceita. Gasta 6 chamadas.
import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const model = process.env.GEMINI_MODEL ?? "gemini-helium";
const png = "iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAS0lEQVR42u3PQQkAAAgAsetfWiP4FgYrsKZeS0BAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEDgsqnc8OJg6Ln3AAAAAElFTkSuQmCC";

console.log(`Sonda Fase 0 | modelo=${model} | chaveConfigurada=${process.env.GEMINI_API_KEY ? "sim" : "nao"}`);

const testes: [string, Record<string, unknown>, (r: any) => boolean][] = [
  ["texto", { input: "Responda apenas: ok" }, (r) => !!r.output_text],
  ["pensamento minimal", { input: "Responda apenas: ok", generation_config: { thinking_level: "minimal" } }, (r) => !!r.output_text],
  ["chamada de função", {
    input: "Leia a entidade lara.",
    tools: [{ type: "function", name: "ler_entidade", description: "Lê uma entidade", parameters: { type: "object", properties: { id: { type: "string" } }, required: ["id"] } }],
  }, (r) => r.steps.some((s: any) => s.type === "function_call" && s.name === "ler_entidade")],
  ["saída estruturada", {
    input: "Lara tem 17 anos. Extraia a idade.",
    response_format: { type: "text", mime_type: "application/json", schema: { type: "object", properties: { idade: { type: "integer" } }, required: ["idade"] } },
  }, (r) => JSON.parse(r.output_text).idade === 17],
  ["imagem", { input: [{ type: "text", text: "Qual a cor? Uma palavra, em português." }, { type: "image", mime_type: "image/png", data: png }] }, (r) => /vermelh/i.test(r.output_text)],
  ["busca do Google (esperado falhar no gratuito)", { input: "Que dia é hoje?", tools: [{ type: "google_search" }] }, (r) => !!r.output_text],
];

for (const [nome, extra, confere] of testes) {
  const inicio = Date.now();
  try {
    const r = await ai.interactions.create({ model, ...extra } as never);
    console.log(confere(r) ? "OK    " : "ESTRANHO", nome, `${Date.now() - inicio}ms`, JSON.stringify((r as any).output_text ?? "").slice(0, 80));
  } catch (e: any) {
    console.log("FALHOU", nome, e?.status, String(e?.message).slice(0, 300));
  }
}

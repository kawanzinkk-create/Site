# Cânone — Inventário Técnico, ADRs e Guia Operacional

## 1. Resumo Arquitetural
- **Frontend**: React 19 + TypeScript + Tailwind CSS v4 (mobile-first `>= 360px` para Android e desktop) + Firebase Auth (Google Sign-In).
- **Backend**: Express + TypeScript (`server.ts`, `server/v1Routes.ts`, `server/studioRoutes.ts`) com validação rigorosa via Zod (`server/schemas/contracts.ts`) e rate limiting em rotas de IA.
- **Banco de Dados**: Cloud SQL for PostgreSQL gerenciado (`spry-acumen-2skhn`, região `us-east1`) via Drizzle ORM (`src/db/schema.ts`, `src/db/projectsRepo.ts`).
- **IA**: `@google/genai` (Interactions API) isolada em adaptador (`server/providers/aiProvider.ts`) com isolamento de conteúdo não confiável (`wrapUntrustedContent`).

## 2. Registros de Decisão Arquitetural (ADRs)
- **ADR-001 (Hidratação não destrutiva — Correção Defeito A)**: `src/utils/projectHydration.ts` substitui a sobrescrita cega em `App.tsx`. Dados salvos pelo usuário têm precedência absoluta; seeds apenas inicializam projetos ausentes ou preenchem campos estritamente `undefined`.
- **ADR-002 (Autenticação & Escopo Multi-usuário)**: Rotas `/api/v1/*` exigem token Bearer válido do Firebase Auth validado no servidor via `firebase-admin` (`src/middleware/auth.ts`). Usuários autenticados leem/gravam apenas projetos de seu próprio `ownerUserId`.
- **ADR-003 (Concorrência Otimista & Soft-Delete)**: `PUT /api/v1/projects/:id` valida `expectedVersion` e retorna **HTTP 409 Conflict** em caso de edição concorrente. Exclusões usam `deletedAt` para evitar perda silenciosa.
- **ADR-004 (Travas Autoritativas no Servidor)**: `getAuthoritativeLockedPillars` consulta a tabela `projects.locked_pillars` no PostgreSQL (e fallback `data/server-locks.json` em testes/preview). Mesmo se um cliente adulterado enviar `travas: []`, o servidor bloqueia com **HTTP 423 Locked**.
- **ADR-005 (Grafo Determinístico de Continuidade)**: `src/utils/continuityGraph.ts` detecta violações físicas (ex.: uso de Wi-Fi quando bloqueado no mundo), saltos etários incompatíveis e desvios de paleta sem depender de cota de IA.
- **ADR-006 (Transparência Honesta de Falhas e Cotas)**: Nenhum erro de API (ex.: HTTP 429 da cota gratuita do Gemini) ou ausência de chave paga de imagem é mascarado por mock silencioso.

## 3. Operação 100% no Celular Android (Sem PC / Sem Terminal)
1. **Abrir o Estúdio**: Acesse a URL do aplicativo no Chrome/Edge do Android. Tudo funciona diretamente na tela (`360px+`).
2. **Conectar sua conta**: Toque em **Entrar** no cabeçalho superior direito e faça login com Google para ativar salvamento em nuvem e histórico de revisões. O indicador ao lado da marca mostra *Rascunho local*, *Salvando...*, *Salvo na nuvem* ou *Conflito (409)*.
3. **Proteger capítulos aprovados**: Na aba **Memória & Versões → Travas & Grafo**, marque os capítulos fechados. Travas são gravadas no servidor e bloqueiam alterações automáticas até você destravar.
4. **Rodar checagem determinística**: Ainda em **Travas & Grafo**, veja o mapa de entidades e toque em **Validar grafo no servidor** (funciona mesmo sem cota de IA).
5. **Backup e Portabilidade**: Use **Backup .json** e **Reimportar .json** em **Projetos** para levar sua franquia completa entre aparelhos a qualquer momento.

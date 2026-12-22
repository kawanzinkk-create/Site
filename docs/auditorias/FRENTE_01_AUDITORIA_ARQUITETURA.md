# RELATÓRIO DE AUDITORIA — FRENTE 01: ARQUITETURA E ENGENHARIA DE SOFTWARE (ETAPA 1)

**Plataforma:** Cânone — Ecossistema de Inteligência Criativa  
**Data:** 21/12/2026  
**Escopo da etapa:** Diagnóstico técnico integral (inspeção arquitetural do repositório, mapeamento de módulos, dívida técnica, riscos, dependências e arquitetura futura recomendada).

---

## A. Diagnóstico geral

**Resposta direta:**
**Não.** Na condição atual, a arquitetura **não é suficientemente sólida** para sustentar com segurança, previsibilidade e escalabilidade uma plataforma profissional multiusuário de inteligência criativa, gestão de propriedades intelectuais e produção audiovisual/comercial.

O Cânone atingiu o estágio de **protótipo funcional avançado / MVP de alto escopo (~21.433 linhas de código em 49 arquivos `.ts`/`.tsx`)** com **núcleo conceitual e de domínio valioso** que deve ser preservado — destacando-se:
- A hidratação não destrutiva de projetos (`src/utils/projectHydration.ts`).
- O grafo determinístico de continuidade sem dependência de LLM (`src/utils/continuityGraph.ts`).
- O motor formal de governança em 7 estados (`src/utils/governance.ts`, `src/db/governanceRepo.ts`).
- A camada `/api/v1/projects*` e `/api/v1/projects/:id/governance*` com autenticação Firebase Admin, registro de trilha de segurança e validação Zod.

Entretanto, o crescimento rápido em camadas sobrepostas produziu **acoplamento estrutural severo**, **brechas críticas de segurança e isolamento de inquilinos (`multi-tenant`)**, **conflito determinístico de sincronização entre estado local e banco em nuvem**, **monólitos de até 1.413 linhas no frontend e 1.310 linhas no backend**, **abstração de provedor de IA ignorada na prática** e **persistência dividida ("split-brain") entre PostgreSQL, arquivos JSON locais em `data/` e `localStorage`**.

---

## B. Mapa da arquitetura existente

### 1. Estrutura de diretórios
```text
/app/applet
├── package.json, tsconfig.json, vite.config.ts, vitest.config.ts
├── index.html, metadata.json, .env.example, firebase-applet-config.json
├── bun.lock                          # Sem package-lock.json no repositório
├── server.ts                         # Entrada Express + Vite/SPA + 7 rotas legadas de IA/health
├── server/
│   ├── v1Routes.ts                   # Rotas /api/v1/* (projetos, travas, versões, continuidade)
│   ├── governanceRoutes.ts           # Rotas /api/v1/projects/:id/governance/*
│   ├── studioRoutes.ts               # 17 rotas /api/studio/* (agentes, salas, labs, validação)
│   ├── studioStore.ts                # Persistência JSON local (data/canone-studio-store.json) + cache
│   ├── agentsRegistry.ts             # Catálogo e prompts dos 14 agentes de IA
│   ├── validationSuite.ts            # Suíte de testes automatizados locais + desafios ao vivo + auditoria
│   ├── providers/aiProvider.ts       # Adaptador AiProviderAdapter (não utilizado) + wrapUntrustedContent
│   └── schemas/contracts.ts          # Contratos Zod (v1, governança e 3 rotas auxiliares)
├── src/
│   ├── main.tsx, App.tsx, index.css, types.ts
│   ├── components/                   # 20 componentes React (vários >1.000 linhas)
│   ├── data/                         # Seeds iniciais (A Última Tela, exemplo, dossiê, crônica)
│   ├── db/
│   │   ├── index.ts                  # Pool PostgreSQL + Drizzle ORM
│   │   ├── drizzle.config.ts         # Config Drizzle Kit (ssl: false)
│   │   ├── schema.ts                 # 10 tabelas PostgreSQL
│   │   ├── users.ts                  # getOrCreateUser, recordSecurityEvent
│   │   ├── projectsRepo.ts           # CRUD nuvem, travas, versões, memória, grafo, validation_runs
│   │   └── governanceRepo.ts         # Persistência 7 estados + ledger JSON local
│   ├── lib/
│   │   ├── firebase.ts               # Auth cliente Google Sign-In + authFetch/optionalAuthFetch
│   │   └── firebase-admin.ts         # Admin SDK para validar Bearer JWT
│   ├── middleware/auth.ts            # requireAuth e optionalAuth
│   └── utils/                        # governança, migração, versionamento, grafo, hidratação, exportação
├── data/                             # Estado local em disco (canone-studio-store.json, server-locks.json, server-governance.json)
├── docs/                             # Constituição, Artigo V, INVENTARIO_E_ADRS.md
├── public/                           # Ativos estáticos
└── tests/                            # 5 suítes Vitest (Node/Supertest, sem DOM/React)
```

### 2. Fluxo de comunicação entre as camadas
1. **Frontend (`src/App.tsx` + `src/components/*`)**:
   - Mantém todo o array `projects: FranchiseBible[]` em estado React no componente raiz `App.tsx`, sincronizando integralmente em `localStorage` (`canone_franquias_v6`) a cada mudança.
   - Quando autenticado via Firebase Auth (`src/lib/firebase.ts`), executa debounce de 850ms (`App.tsx:334`) enviando `PUT /api/v1/projects/:id` com todo o objeto `FranchiseBible` e `expectedVersion`.
   - Os painéis filhos (`BibleWorkspace`, `IntelligenceHubView`, `AuditorPanel`, `WritersRoomPanel`, `CharacterLabPanel`, `VisualLabPanel`, `AudienceLabPanel`, `ValidationPanel`, `GovernancePanel`) disparam chamadas `fetch(...)` ou `authFetch(...)`/`optionalAuthFetch(...)` diretamente para a API sem camada de cliente HTTP ou gerenciamento de estado assíncrono centralizado.
2. **Backend (`server.ts` + `server/*`)**:
   - **Camada Legada (`server.ts`)**: Inicializa `@google/genai` diretamente e expõe 7 rotas `/api/*` inline.
   - **Camada Studio (`server/studioRoutes.ts`)**: Expõe 17 rotas `/api/studio/*` consumindo `ai` diretamente, gravando uso/logs/templates/cache/execuções em `server/studioStore.ts` (`data/canone-studio-store.json`) e parcialmente em PostgreSQL (`validation_runs`).
   - **Camada v1 & Governança (`server/v1Routes.ts`, `server/governanceRoutes.ts`)**: Protegida por `requireAuth` (exceto `/api/v1/continuity/analyze`), valida payloads com `server/schemas/contracts.ts` e delega persistência para `src/db/projectsRepo.ts` e `src/db/governanceRepo.ts`.
3. **Agentes de IA (14 perfis em `server/agentsRegistry.ts`)**:
   - `showrunner`, `arquiteto_biblia`, `psicologo_personagem`, `arquiteto_mundo`, `roteirista_viral`, `continuista`, `diretor_arte`, `pesquisador`, `critico_publico`, `produtor_executivo`, `showrunner_chefe`, `estrategista_comercial`, `bibliotecario_canon`, `auditor_independente`.
   - Injetam contexto resumido do cânone + resumo de governança (`buildAgentGovernanceContext`), usando diretamente `@google/genai` (`ai.interactions.create` com modelo `MODEL_ID` — `gemini-helium` por padrão em `server.ts:30` e `server/providers/aiProvider.ts:4`).
4. **Mecanismos de persistência (3 camadas coexistentes)**:
   - **Navegador:** `localStorage` (`canone_franquias_v6`).
   - **Disco do servidor (`data/`):** `canone-studio-store.json`, `server-locks.json`, `server-governance.json`.
   - **PostgreSQL (Cloud SQL):** 10 tabelas via Drizzle ORM (`src/db/schema.ts`).

---

## C. Inventário dos módulos e responsabilidades

### 1. Inventário técnico por camada
| Camada | Módulos principais | Responsabilidade atual | Problema principal de design |
| :--- | :--- | :--- | :--- |
| **Entrada / Servidor** | `server.ts` (1.132 linhas) | Boot Express, Vite SSR/SPA, rate limit, prompts extensos, 7 rotas `/api/*`, registro de sub-rotas | Concentra configuração HTTP, prompts de IA, regras de trava e parse JSON no mesmo arquivo |
| **Rotas API v1 & Gov** | `server/v1Routes.ts` (275), `server/governanceRoutes.ts` (350) | CRUD projetos, travas, versões, grafo de continuidade, workflow 7 estados | `/api/v1/continuity/analyze` sem `requireAuth`; acoplamento direto com `src/db/*` |
| **Rotas Studio** | `server/studioRoutes.ts` (1.310) | 17 endpoints de agentes, squads, salas, labs, pesquisa, produção e suíte de validação | Zero autenticação, zero rate limit, quase zero validação Zod, prompts + orquestração inline |
| **Estado Local Servidor** | `server/studioStore.ts` (430) | Templates, logs, uso de tokens, cache em memória/arquivo e corridas de validação | Singleton global em JSON sem isolamento por usuário (`tenant`) |
| **Motor de Validação** | `server/validationSuite.ts` (1.163) | Testes locais via HTTP loopback, desafios com agentes ao vivo e auditoria independente | Mistura código de teste/diagnóstico com código de produção e faz chamadas HTTP locais em `localhost:PORT` |
| **IA & Contratos** | `server/providers/aiProvider.ts` (100), `server/agentsRegistry.ts` (344), `server/schemas/contracts.ts` (153) | Abstração de provedor (não usada), sanitização `<CONTEUDO_NAO_CONFIAVEL>`, prompts dos 14 agentes, Zod | `AiProviderAdapter` e `DAILY_CALL_BUDGET` definidos mas nunca importados; cobertura Zod parcial |
| **Persistência SQL** | `src/db/schema.ts` (189), `index.ts` (37), `users.ts` (53), `projectsRepo.ts` (678), `governanceRepo.ts` (993) | Schema Drizzle (10 tabelas), ownership, versões, travas, memória, grafo e governança | Falta de índices SQL, `ssl: false` no `drizzle.config.ts`, TOCTOU em `saveUserProject`, duplo ledger JSON+SQL |
| **Auth & Segurança** | `src/lib/firebase.ts` (54), `firebase-admin.ts`, `src/middleware/auth.ts` (71) | Login Google cliente, validação JWT Admin no backend (`requireAuth` / `optionalAuth`) | Apenas rotas `/api/v1/*` usam `requireAuth` |
| **Domínio & Utils** | `src/types.ts` (866), `src/utils/*` (6 arquivos, ~2.008 linhas) | Tipagem geral, 7 estados, migração, versionamento, grafo, hidratação, exportação MD/JSON | Mistura lógica compartilhada cliente/servidor dentro de `src/` sem camada `shared/` |
| **Frontend UI** | `src/App.tsx` (545) + 20 componentes em `src/components/` (~10.900 linhas) | Interface desktop/mobile (`360px+`), estado global e chamadas diretas de API | 4 monólitos (`BibleWorkspace`, `IntelligenceHubView`, `GovernancePanel`, `AuditorPanel`) + 22 `fetch()` inline |
| **Testes** | `tests/` (5 arquivos, ~1.018 linhas) | Testes unitários de hidratação/governança/grafo e integração API Supertest | Nenhum teste de componente React/DOM/E2E, nenhum teste de concorrência ou `requireAuth` real |

### 2. Mapeamento dos 14 Departamentos do Cânone
| Departamento | Onde reside hoje (Frontend / Backend) | Estado arquitetural |
| :--- | :--- | :--- |
| **1. Central (Workspace)** | `BibleWorkspace.tsx` + `Header.tsx` | **Monólito acoplado** (1.413 linhas orquestram quase todas as abas e edição inline) |
| **2. Projetos** | `ProjectsView.tsx` + `v1Routes.ts` + `projectsRepo.ts` | Funcional em nuvem, mas UI (`ProjectsView.tsx:100`) ainda exibe texto legado de armazenamento local apenas |
| **3. Bíblia** | `SeedComposer.tsx`, `CanonBlock1Panel.tsx`, `CanonDossierPanel.tsx`, `BibleWorkspace.tsx` + `server.ts` | Edição e refinamento estruturados; rotas de geração/refinamento sem `requireAuth` ou com `optionalAuth` |
| **4. Personagens** | `CharacterLabPanel.tsx` + `studioRoutes.ts` (`/character-lab`) + `psicologo_personagem` | Depende de chamada direta sem auth e sem controle de trava/governança no endpoint `/character-lab` |
| **5. Mundo** | `BibleWorkspace.tsx` + `arquiteto_mundo` + travas em `v1Routes.ts` | Travas protegidas em `/api/refine-pillar`, porém desprotegidas em `/api/studio/*` |
| **6. Narrativa** | `WritersRoomPanel.tsx`, `ChroniclePanel.tsx`, `BibleWorkspace.tsx` + `studioRoutes.ts` + `server.ts` | `/writers-room` e `/generate-chronicle` gravam/alteram conteúdo sem verificar governança `APROVADO` ou auth |
| **7. Inteligência** | `IntelligenceHubView.tsx` (1.237 linhas) + `studioRoutes.ts` + `agentsRegistry.ts` | Forte concentração de 7 abas operacionais em um único componente React; texto de DB fixo incorreto (`linha 592`) |
| **8. Continuidade** | `MemoryAndVersionsPanel.tsx` + `continuityGraph.ts` + `v1Routes.ts` + `continuista` | Motor determinístico sólido, mas `/api/v1/continuity/analyze` aberto sem auth |
| **9. Direção de arte** | `VisualLabPanel.tsx` + `studioRoutes.ts` (`/visual-consistency`) + `diretor_arte` | Prompts e análise de paleta acoplados a texto livre sem armazenamento de mídia/objetos |
| **10. Produção** | `IntelligenceHubView.tsx` (aba produção) + `studioRoutes.ts` (`/production-plan`) + `produtor_executivo` | Plano gerado on-demand sem persistência relacional dedicada de orçamento/cronograma |
| **11. Validação** | `AuditorPanel.tsx` (1.000), `ValidationPanel.tsx` (285) + `validationSuite.ts` (1.163) + `studioRoutes.ts` | Suíte extensa acoplada ao servidor Express em runtime, disparada via `POST` sem autenticação |
| **12. Administração / Governança** | `GovernancePanel.tsx` (1.182), `GovernanceBadge.tsx` + `governanceRoutes.ts` + `governanceRepo.ts` | Lógica de transição sólida no backend, porém dessincroniza `version` no frontend (`409` após transição) |
| **13. Inteligência comercial** | `AudienceLabPanel.tsx` + `estrategista_comercial` + `critico_publico` | Parcial/exploratório via agente e simulação de público; sem modelagem comercial dedicada |
| **14. Biblioteca de conhecimento** | `IntelligenceHubView.tsx` (busca/templates), `PromptsView.tsx`, `MethodView.tsx`, `studioStore.ts` | Templates e histórico globais em JSON compartilhado entre todos os usuários |

---

## D. Problemas identificados e suas evidências

### Severidade CRÍTICO

#### C1. Endpoints de IA e mutação do Estúdio expostos sem autenticação (`requireAuth`) nem rate limit
- **Arquivo e localização exata:**
  - `server.ts:405` (`POST /api/generate-bible`), `server.ts:570` (`POST /api/generate-episode-script`), `server.ts:652` (`POST /api/generate-chronicle`), `server.ts:747` (`POST /api/audit-script`).
  - `server.ts:466` (`POST /api/refine-pillar`) e `server.ts:935` (`POST /api/apply-audit-fix`) usam apenas `optionalAuth`.
  - `server/studioRoutes.ts:198–1292` (todas as 17 rotas `/api/studio/*`, incluindo `POST /api/studio/templates`, `DELETE /api/studio/templates/:id`, `/run-agent`, `/run-squad`, `/writers-room`, `/character-lab`, `/research`, `/validation/run`, `/validation/final-audit`).
  - `server/v1Routes.ts:246` (`POST /api/v1/continuity/analyze`).
- **Evidência encontrada:** Ausência de `requireAuth` e `aiRateLimit` em 19 das 21 rotas que invocam o SDK Gemini ou manipulam estado de estúdio. Em `server/studioRoutes.ts:223–250`, qualquer cliente anônimo pode criar e excluir templates do servidor (`DELETE /api/studio/templates/:id`) ou ler execuções e logs globais (`GET /api/studio/meta`, `GET /api/studio/validation/history`).
- **Consequência técnica:** Qualquer terceiro na internet pode consumir integralmente a cota/faturamento da `GEMINI_API_KEY`, executar ataques de DoS por exaustão de CPU/API, adulterar templates compartilhados e acessar logs/execuções de outros usuários.
- **Solução recomendada:** Aplicar `requireAuth` e `aiRateLimit` (com chave composta por `user.uid` + IP confiável) como padrão em todos os endpoints de IA e mutação, mantendo anônimo apenas `/api/health` e assets públicos; vincular templates e históricos ao `ownerUserId`.
- **Dependências para corrigir:** Definição da política de modo demonstração e propagação de `authFetch` nos 22 `fetch()` de `src/components/*`.

#### C2. Dessincronização determinística de versão (`HTTP 409 VERSION_CONFLICT`) após transições de governança
- **Arquivo e localização exata:**
  - `src/db/governanceRepo.ts:740–754` (incrementa `projects.version` no PostgreSQL e retorna `{ record, transition, lockedPillars }` sem `projectVersion`).
  - `src/components/GovernancePanel.tsx:127–164` (`fetchServerGovernance` faz `PUT /api/v1/projects/:id` direto com payload reduzido sem atualizar o `cloudVersions` de `App.tsx`) e `GovernancePanel.tsx:285–315` (chama `applyGovernanceToBible` -> `onUpdateBible` -> dispara auto-save em `src/App.tsx:334`).
  - `src/App.tsx:162, 334–376` (mantém `cloudVersions[id]` em memória local e envia `expectedVersion` no `PUT /api/v1/projects/:id`).
- **Evidência encontrada:** Quando o usuário autenticado aprova, rejeita ou transiciona um item em `GovernancePanel`, o backend incrementa `projects.version` para `N+1` (`governanceRepo.ts:740`), mas não devolve a nova versão ao `App.tsx`. Em seguida, `onUpdateBible` aciona `scheduleCloudSave` após 850ms enviando `expectedVersion = N`, o que faz `saveUserProject` (`src/db/projectsRepo.ts:251`) rejeitar a gravação com `HTTP 409 VERSION_CONFLICT`.
- **Consequência técnica:** Falha silenciosa ou banner falso de conflito após ações legítimas de governança, risco de perda de edições subsequentes do criador e estado divergente entre cliente e banco.
- **Solução recomendada:** Retornar `projectVersion` em todos os endpoints de mutação em `/api/v1/projects/:id/governance/*` e `/locks`, atualizar o estado central de versão no `App.tsx` (ou adotar React Query/store única com invalidação), e remover o `PUT /api/v1/projects/:id` paralelo em `GovernancePanel.tsx:151`.
- **Dependências para corrigir:** Extração do gerenciamento de sincronização/versão de `App.tsx` para um hook/repositório cliente único.

#### C3. Condição de corrida TOCTOU no controle de concorrência otimista (`saveUserProject`)
- **Arquivo e localização exata:** `src/db/projectsRepo.ts:251–256` e `src/db/projectsRepo.ts:321–331`.
- **Evidência encontrada:** `saveUserProject` verifica `if (existing && typeof expectedVersion === 'number' && existing.version !== expectedVersion)` **fora** de `db.transaction(...)` (linha 251) e, dentro da transação (linha 331), executa `.where(and(eq(projects.id, bible.id), eq(projects.ownerUserId, userId)))` **sem** `eq(projects.version, expectedVersion)` na cláusula `WHERE`.
- **Consequência técnica:** Duas requisições simultâneas (`expectedVersion = 5`) podem ambas passar pela checagem inicial e a segunda sobrescrever silenciosamente a primeira, anulando a proteção do ADR-003.
- **Solução recomendada:** Mover a verificação atômica para dentro do `UPDATE ... WHERE id = ? AND owner_user_id = ? AND version = ? RETURNING *` dentro da transação, lançando `VersionConflictError` se `updated.length === 0`.
- **Dependências para corrigir:** Nenhuma; correção localizada em `projectsRepo.ts`.

#### C4. Persistência global em arquivo JSON sem isolamento multi-tenant (`split-brain` e vazamento entre usuários)
- **Arquivo e localização exata:**
  - `server/studioStore.ts:28, 108–178` (`data/canone-studio-store.json`, `memoryStore` singleton, `getCachedResult`, `getStoreSummary`, `addTemplate`, `deleteTemplate`).
  - `src/db/projectsRepo.ts:37, 88–103` (`data/server-locks.json`) e `src/db/governanceRepo.ts:66, 149–162` (`data/server-governance.json`).
- **Evidência encontrada:** `studioStore.ts` grava `usage`, `activityLog`, `templates`, `cache` e `validationRuns` em um único JSON global em disco usando `fs.writeFileSync`/`renameSync`, sem campo `userId`/`tenantId`. `getCachedResult` (`studioStore.ts:159`) indexa por hash sem `userId`. Além disso, `getAuthoritativeLockedPillars` e `getAuthoritativeGovernanceProtectedTargets` fazem união (`Set`) entre o ledger local em `data/` e o PostgreSQL.
- **Consequência técnica:** Vazamento potencial de resultados de IA em cache, logs e templates entre usuários distintos; incompatibilidade com múltiplas instâncias/réplicas no Cloud Run; mistura entre estado de testes locais e banco.
- **Solução recomendada:** Migrar templates, cache, logs de atividade e métricas de uso para PostgreSQL (com `owner_user_id` e TTL) ou Redis; restringir arquivos `data/*.json` exclusivamente para ambiente de teste/desenvolvimento sem banco (`!isDatabaseConfigured()`).
- **Dependências para corrigir:** Novas tabelas/colunas em `src/db/schema.ts` e atualização das rotas `/api/studio/*` para exigir usuário autenticado.

#### C5. Rota `/api/apply-audit-fix` valida com Zod mas consome `req.body` bruto e não isola conteúdo não confiável
- **Arquivo e localização exata:** `server.ts:937–960`.
- **Evidência encontrada:** A linha 937 executa `const parsedReq = ApplyAuditFixContractSchema.safeParse(req.body);`, porém a linha 942 descarta `parsedReq.data` e lê `const { mode, bible, externalText, finding } = req.body ?? {};`. Além disso, nas linhas 956–959, `externalText` e `finding.*` são interpolados diretamente no prompt sem `wrapUntrustedContent(...)`.
- **Consequência técnica:** Campos não saneados de `req.body` podem vazar para a lógica e texto externo do usuário entra no prompt sem delimitação explícita anti-injeção de prompt.
- **Solução recomendada:** Utilizar exclusivamente `parsedReq.data`, envolver textos de usuário com `wrapUntrustedContent` e estender validação Zod rigorosa a todas as rotas de IA.
- **Dependências para corrigir:** Nenhuma.

---

### Severidade ALTO

#### A1. Rate limiter ineficaz ou causador de DoS global atrás de proxy reverso e cobertura parcial
- **Arquivo e localização exata:** `server.ts:360–395` (`aiRateLimit`), ausente `app.set('trust proxy', ...)` em `server.ts` / `server/`.
- **Evidência encontrada:** `aiRateBuckets` usa `req.ip || 'local'` em memória local sem `trust proxy` e é aplicado em apenas 2 rotas (`/api/refine-pillar` e `/api/apply-audit-fix`).
- **Consequência técnica:** Atrás de Cloud Run/proxy, todos os usuários compartilham o mesmo bucket de IP (DoS coletivo) e as outras ~19 rotas de IA permanecem sem limite algum.
- **Solução recomendada:** Configurar `app.set('trust proxy', 1)`, autenticar rotas e aplicar rate limit por `req.user.uid` + IP com store distribuído.
- **Dependências para corrigir:** C1 (`requireAuth` nas rotas de IA).

#### A2. `AiProviderAdapter` e `DAILY_CALL_BUDGET` são código morto — acoplamento direto ao SDK `@google/genai`
- **Arquivo e localização exata:** `server/providers/aiProvider.ts:5, 47–100` vs `server.ts:25–30` e 20+ chamadas em `server.ts`, `server/studioRoutes.ts` e `server/validationSuite.ts`.
- **Evidência encontrada:** Zero importações de `AiProviderAdapter` e zero usos de `DAILY_CALL_BUDGET`. Todas as chamadas invocam `ai.interactions.create({ model: MODEL_ID, ... })` diretamente.
- **Consequência técnica:** O limite diário `CANONE_DAILY_AI_LIMIT` nunca é aplicado, não há abstração real para troca/fallback de provedor, e políticas de retry/timeout/segurança ficam dispersas.
- **Solução recomendada:** Transformar `AiProviderAdapter` em serviço injetado obrigatório (`LLMProvider`) e remover acesso direto ao SDK nas rotas.
- **Dependências para corrigir:** Padronização dos schemas estruturados de saída entre rotas e provedor.

#### A3. Bypass de travas autoritativas e governança `APROVADO` fora das 2 rotas legadas
- **Arquivo e localização exata:** `server/studioRoutes.ts:496` (`/writers-room`), `server/studioRoutes.ts:625` (`/character-lab`), `server.ts:570` (`/api/generate-episode-script`), `server.ts:652` (`/api/generate-chronicle`), `server/studioRoutes.ts:262` (`/run-agent`).
- **Evidência encontrada:** Apenas `/api/refine-pillar` e `/api/apply-audit-fix` consultam `getAuthoritativeLockedPillars` e `getAuthoritativeGovernanceProtectedTargets`.
- **Consequência técnica:** Itens `APROVADO` ou travados no servidor podem sofrer geração/mutação conflitante por outros endpoints do estúdio.
- **Solução recomendada:** Extrair `assertCanModifyCanonTarget(userId, projectId, target)` e aplicá-lo em todas as rotas de geração ou edição canônica.
- **Dependências para corrigir:** C1 (`requireAuth`).

#### A4. Gargalo de escrita e risco de estouro de cota em `localStorage` e PostgreSQL
- **Arquivo e localização exata:** `src/App.tsx:78–86, 334–376`, `src/db/projectsRepo.ts:321–436`, `src/components/BibleWorkspace.tsx:90`, `IntelligenceHubView.tsx:64`, `AuditorPanel.tsx:454`.
- **Evidência encontrada:**
  1. `App.tsx:82` serializa todos os projetos inteiros em `localStorage` sincronamente a cada mudança (com `catch {}` silencioso se exceder ~5MB).
  2. A cada 850ms de digitação autenticado, `PUT /api/v1/projects/:id` envia o objeto `FranchiseBible` completo, e `projectsRepo.ts` insere novo snapshot em `canon_versions`, apaga/reinsere até 120 `continuity_edges` e executa loop sequencial de até 60 `INSERT ... ON CONFLICT DO UPDATE` em `memory_entries` fora da transação principal (linhas 407–434).
- **Consequência técnica:** Travamento da thread principal no Android, perda silenciosa de rascunho local se `localStorage` atingir limite e pressão de I/O no Cloud SQL.
- **Solução recomendada:** Endpoints incrementais de atualização parcial, `IndexedDB` no cliente, batch SQL dentro da transação e memoização de `ensureStudioState`.
- **Dependências para corrigir:** Reestruturação dos contratos `/api/v1/projects/:id/*`.

#### A5. Schema PostgreSQL sem índices em chaves estrangeiras e colunas de consulta frequente
- **Arquivo e localização exata:** `src/db/schema.ts:1–189`.
- **Evidência encontrada:** Nenhuma das 10 tabelas define `.index()` explícito além das PKs e `users.firebase_uid`.
- **Consequência técnica:** Sequential scans em filtros por `owner_user_id`, `deleted_at`, `project_id`, `target_type/target_id` e `record_id` conforme a base cresce.
- **Solução recomendada:** Adicionar índices compostos no `schema.ts` e índice único em `governance_records(project_id, target_type, target_id)`.
- **Dependências para corrigir:** Migration controlada via Drizzle em frente futura.

#### A6. Monólitos no Frontend e Backend violando Separação de Responsabilidades (SoC)
- **Arquivo e localização exata:** `BibleWorkspace.tsx` (1.413), `IntelligenceHubView.tsx` (1.237), `GovernancePanel.tsx` (1.182), `AuditorPanel.tsx` (1.000), `MemoryAndVersionsPanel.tsx` (749); `server/studioRoutes.ts` (1.310), `server/validationSuite.ts` (1.163), `server.ts` (1.132), `src/db/governanceRepo.ts` (993), `src/db/projectsRepo.ts` (678).
- **Evidência encontrada:** Componentes React misturam markup, estado complexo, mutação de domínio e 22 `fetch()` diretos; rotas Express misturam HTTP, prompts e regras de negócio.
- **Consequência técnica:** Alto risco de regressão, baixa testabilidade e baixa velocidade de evolução.
- **Solução recomendada:** Fatiar componentes por departamento (<300 linhas), extrair `src/services/api/*` + hooks, e separar `routes/`, `services/`, `prompts/` e `repositories/` no backend.
- **Dependências para corrigir:** Contratos tipados compartilhados (`shared/`).

#### A7. Inconsistência operacional no script de produção (`npm start` e `drizzle.config.ts`)
- **Arquivo e localização exata:** `package.json:9` (`"start": "node server.ts"`), `server.ts:1106–1118`, `src/db/drizzle.config.ts:11–14, 26` (`ssl: false`).
- **Evidência encontrada:** `server.ts:1106` serve `dist/` apenas se `NODE_ENV === 'production'`; caso contrário carrega Vite em middleware. `drizzle.config.ts:26` fixa `ssl: false` e lança erro no carregamento se credenciais admin estiverem ausentes. *(Observação: o erro imediato de importação JSON em `node server.ts` no Cloud Run em `firebase-admin.ts` e `studioVersioning.ts` já foi corrigido em sequência ao fechamento do diagnóstico inicial.)*
- **Consequência técnica:** Sem `NODE_ENV=production` configurado no runtime, `npm start` sobe Vite dev server em produção; CLI Drizzle sem TLS configurável.
- **Solução recomendada:** Garantir `NODE_ENV=production` no ambiente de deploy ou build dedicado do servidor e parametrizar SSL no `drizzle.config.ts`.
- **Dependências para corrigir:** Revisão de scripts de build/deploy.

#### A8. Informações enganosas na UI sobre estado de persistência e erros engolidos silenciosamente
- **Arquivo e localização exata:** `src/components/IntelligenceHubView.tsx:592` (`Banco em nuvem / Multi-dispositivo · Não provisionado`), `src/components/ProjectsView.tsx:100–102`, e `catch {}` vazios em `src/App.tsx:49, 83, 373`, `GovernancePanel.tsx:166`, `ValidationPanel.tsx:45`, `IntelligenceHubView.tsx:118`, `server/studioStore.ts:133`.
- **Evidência encontrada:** Textos hardcoded contradizem o provisionamento real do Cloud SQL e falhas de persistência/rede são descartadas sem retorno visual.
- **Consequência técnica:** Diagnóstico falso para o usuário e ocultação de falhas reais de salvamento.
- **Solução recomendada:** Dirigir rótulos pelo estado real de `/api/health` + `/api/studio/meta` + `auth.currentUser` e substituir `catch {}` mudos por tratamento explícito.
- **Dependências para corrigir:** Hook central de ambiente/sessão.

---

### Severidade MÉDIO

#### M1. `tsconfig.json` sem `"strict": true` e casts `as unknown as` mascarando desvios de tipo
- **Arquivo e localização exata:** `tsconfig.json:1–29`; `server/v1Routes.ts:119, 258`, `server/governanceRoutes.ts:150`, `src/db/projectsRepo.ts:195, 267, 328`, `src/db/governanceRepo.ts:424, 729`, `server/schemas/contracts.ts:22`.
- **Evidência encontrada:** Ausência de `"strict": true`, `"noImplicitAny"`, `"strictNullChecks"` e validação `.passthrough()` na `FranchiseBibleMinimalSchema`.
- **Consequência técnica:** Inconsistências de tipos em payloads/JSON só surgem em runtime.
- **Solução recomendada:** Habilitar `strict: true` e schemas Zod modulares por subdomínio.
- **Dependências para corrigir:** Camada `shared/`.

#### M2. Ausência de cobertura de testes no Frontend (React/DOM), autenticação real e concorrência
- **Arquivo e localização exata:** `vitest.config.ts:1–10` (`environment: 'node'`), `tests/*.test.ts` (apenas 5 arquivos backend/unitários).
- **Evidência encontrada:** Sem `jsdom`, `@testing-library/react`, E2E ou testes de corrida SQL / verificação de token real.
- **Consequência técnica:** Regressões visuais, mobile `360px` ou fluxos de conflito na UI passam sem detecção automatizada.
- **Solução recomendada:** Adicionar testes DOM/React + testes de concorrência e autorização multiusuário.
- **Dependências para corrigir:** Modularização da UI e pacotes de teste.

#### M3. Acoplamento cruzado entre `server/` e `src/` sem camada `shared/`
- **Arquivo e localização exata:** `server/studioRoutes.ts:3–36`, `server/validationSuite.ts:7–36`, `server/v1Routes.ts:2–18`, `server/governanceRoutes.ts:2–22`.
- **Evidência encontrada:** Backend importa arquivos diretamente de `src/types.ts`, `src/utils/*`, `src/db/*` e `src/middleware/*`.
- **Consequência técnica:** Fronteira difusa entre código de navegador e Node.js (como visto no bug de extensão `.ts` em `studioVersioning.ts`).
- **Solução recomendada:** Separar explicitamente `shared/`, `server/` e `src/`.
- **Dependências para corrigir:** Reorganização de pastas e `tsconfig.json`.

#### M4. Validação de suíte de testes misturada ao servidor de produção e loopback HTTP interno
- **Arquivo e localização exata:** `server/validationSuite.ts:1–1163`, `server/studioRoutes.ts:1272–1286`.
- **Evidência encontrada:** `POST /api/studio/validation/run` dispara requisições contra `127.0.0.1:${port}` dentro do processo de produção.
- **Consequência técnica:** Acopla código de QA ao servidor em produção e consome sockets/threads próprios.
- **Solução recomendada:** Testar serviços diretamente em memória nos testes e restringir rotas administrativas de diagnóstico.
- **Dependências para corrigir:** Camada `services/` e C1.

#### M5. Tratamento de payload JSON malformado, tamanho de upload e cabeçalhos HTTP básicos
- **Arquivo e localização exata:** `server.ts:361–367`, `src/components/ProjectsView.tsx`.
- **Evidência encontrada:** Sem error handler global para `SyntaxError` de `express.json`, sem `CSP` e sem limite prévio no leitor de JSON importado.
- **Consequência técnica:** Respostas HTML em JSON inválido e menor defesa em profundidade.
- **Solução recomendada:** Error handler JSON global, headers de segurança e validação de tamanho no `FileReader`.
- **Dependências para corrigir:** Nenhuma.

---

### Severidade BAIXO

#### B1. Duplicação de utilitários e constantes de UI/Domínio
- **Arquivo e localização exata:** `slugify` repetido em `ProjectsView.tsx:62`, `PromptsView.tsx:31`, `ChroniclePanel.tsx:106`, `exportPortability.ts:45`; feedback `"Copiado!"` repetido em vários painéis.
- **Evidência encontrada:** Lógica simples replicada localmente.
- **Consequência técnica:** Manutenção repetitiva.
- **Solução recomendada:** Centralizar em `src/utils/formatters.ts` e hooks compartilhados.
- **Dependências para corrigir:** Nenhuma.

#### B2. Pacotes de build, tipos e testes alocados em `dependencies` em vez de `devDependencies`
- **Arquivo e localização exata:** `package.json:15–35` (`@tailwindcss/vite`, `@types/pg`, `@types/supertest`, `@vitejs/plugin-react`, `drizzle-kit`, `supertest`, `vite`, `vitest`).
- **Evidência encontrada:** Ferramentas de desenvolvimento/teste listadas em `dependencies`.
- **Consequência técnica:** Imagem de produção maior que o necessário.
- **Solução recomendada:** Mover para `devDependencies` quando houver build prévio do servidor.
- **Dependências para corrigir:** Separação clara de build servidor vs cliente.

---

## E. Dívida técnica

1. **Segurança e autorização desiguais:** `/api/v1/*` com `requireAuth` e Zod vs `/api/studio/*` e `/api/*` abertas.
2. **Sincronização em 3 fontes de verdade:** `localStorage` + `data/*.json` + PostgreSQL sem reconciliação única de versão (`409` em `GovernancePanel`).
3. **Monólitos estruturais:** ~5.581 linhas em 5 arquivos React e ~4.705 linhas em 4 arquivos de servidor.
4. **Tipagem frouxa:** `tsconfig.json` sem `strict: true` + `.passthrough()` nos contratos Zod.
5. **Observabilidade ausente:** Sem logger estruturado por requisição/usuário e múltiplos `catch {}` mudos.
6. **Código morto:** `AiProviderAdapter` e `DAILY_CALL_BUDGET` sem uso e referência legada a `server.js` em `package.json:11`.

---

## F. Riscos arquiteturais

| Risco | Probabilidade | Impacto | Origem estrutural |
| :--- | :--- | :--- | :--- |
| **Abuso de cota / custo de IA por terceiros** | Alta | Crítico | 19 rotas de IA sem `requireAuth` nem `aiRateLimit` |
| **Conflitos `409` e perda silenciosa de edições** | Alta | Alto | `GovernancePanel` incrementa `projects.version` sem atualizar `App.tsx` + TOCTOU em `projectsRepo.ts` + `catch {}` em `localStorage` |
| **Vazamento de cache/dados entre usuários e falha em escala horizontal** | Alta (em produção multiusuário) | Crítico | `data/canone-studio-store.json` e `memoryStore` globais sem `tenantId` |
| **Degradação severa de banco e UI com crescimento dos projetos** | Média/Alta | Alto | Payload JSON monolítico a cada 850ms + 60 `INSERT`s sequenciais + falta de índices SQL |
| **Aprisionamento de fornecedor (`Vendor Lock-in`)** | Alta | Médio/Alto | Uso direto de `ai.interactions.create` (`@google/genai`) e `gemini-helium` sem adaptador ativo |
| **Regressões invisíveis no Frontend Android** | Média | Médio | Zero testes de UI/DOM/E2E e componentes >1.000 linhas |

---

## G. Dependências e tecnologias

### 1. Stack e ambiente verificados
- **Runtime:** Node `v22.24.0` (Cloud Run rodando `v22.23.5`), npm `10.9.9` (`bun.lock` no repo; sem `package-lock.json`).
- **Frontend:** React `^19.0.1`, Vite `^8.3.0`, Tailwind CSS `^4.3.3`, Lucide React `^0.546.0`, Firebase SDK `^13.5.1`.
- **Backend & Banco:** Express `^4.21.2` (`4.22.3` instalado), Drizzle ORM `^0.45.4`, `pg` `^8.23.1`, `firebase-admin` `^14.7.0`, `zod` `^4.6.7`, `@google/genai` `^2.4.0` (`2.32.0` instalado).
- **Tooling:** TypeScript `^7.0.2`, Vitest `^5.1.2`, `tsx` `^4.21.0`, `esbuild` `^0.25.0`.

### 2. Pacotes desatualizados (`npm outdated --long`) e limitações
- `@google/genai`: `2.32.0` -> `3.12.0`
- `dotenv`: `17.4.2` -> `18.0.10`
- `express`: `4.22.3` -> `5.3.0`
- `lucide-react`: `0.546.0` -> `1.94.0`
- `esbuild`: `0.25.12` -> `0.28.2`
- `@types/node`: `22.20.8` -> `26.6.12` (manter 22.x compatível com Node 22)
- `@types/express`: `4.17.25` -> `5.0.6` (manter 4.x enquanto Express for 4.x)
- **Ausências:** ESLint, `@testing-library/react` / `jsdom`.
- **Limitação de CVE audit:** `npm audit --json` retornou `ENOLOCK` porque o repositório usa `bun.lock` e não possui `package-lock.json`.

---

## H. Arquitetura futura recomendada

Preserva React 19, Tailwind CSS v4, TypeScript, Express, Drizzle ORM + PostgreSQL Cloud SQL, Firebase Auth/Admin, Zod, grafo determinístico e governança 7 estados, reorganizando as fronteiras:

```text
shared/
  types/          # Tipos puros de domínio
  schemas/        # Contratos Zod completos compartilhados
  domain/         # Regras determinísticas (governança, grafo, versionamento)
server/
  app.ts          # Bootstrap Express, headers, trust proxy, error handler JSON
  middleware/     # requireAuth, rateLimit (uid+IP), validateBody, requestId
  routes/         # Controladores HTTP finos
  services/       # ProjectService, GovernanceService, LockGuardService, ContinuityService
  providers/      # Interface LLMProvider + adaptadores (Gemini, OpenAI, etc.) + BudgetGuard
  prompts/        # Registro e templates dos 14+ agentes
  repositories/   # Acesso exclusivo Drizzle/PostgreSQL
  jobs/           # Fila assíncrona (auditorias longas, suítes, geração de mídia)
src/
  services/api/   # Client HTTP único (authFetch + tratamento uniforme 401/409/423/429)
  hooks/          # useProjectSync, useGovernance, useAgentAction, useClipboard
  features/       # Módulos por departamento (<300 linhas), mobile-first 360px+
```

- **Multiusuário e RBAC:** Tabela `project_members` (`owner`, `editor`, `reviewer`, `viewer`).
- **Volume de dados:** Endpoints granulares (`PATCH /pillars/:pillar`, etc.) + `IndexedDB` local em vez de `localStorage` único.
- **Múltiplos provedores de IA:** `LLMProvider` único com `wrapUntrustedContent` e `DAILY_CALL_BUDGET`.
- **Jobs assíncronos, mídia e busca:** Fila para tarefas longas (`job_runs`), Object Storage (GCS) para mídias e PostgreSQL FTS (`tsvector` / `pgvector`) para busca avançada.

---

## I. Plano de correção priorizado

1. **Fase 0 — Estanque de Segurança e Integridade:** `requireAuth` + `aiRateLimit` em todas as rotas de IA/estúdio, `trust proxy`, correção de `/api/apply-audit-fix`, correção do conflito `409` em `GovernancePanel`, correção TOCTOU em `projectsRepo.ts` e eliminação de vazamento cross-tenant em `studioStore.ts`.
2. **Fase 1 — Contratos, Banco e Provedor Único de IA:** Camada `shared/`, `strict: true` no TS, índices SQL no `schema.ts`, migração de templates/cache/logs para PostgreSQL por usuário e ativação obrigatória de `LLMProvider` + `LockGuardService`.
3. **Fase 2 — Modularização do Backend:** Fatiar `server.ts`, `studioRoutes.ts` e `validationSuite.ts` em `routes/`, `services/`, `prompts/` e `repositories/`.
4. **Fase 3 — Modularização do Frontend e UX Honesta:** Client HTTP único, eliminação de `catch {}` mudos, correção de textos hardcoded sobre nuvem, quebra dos 5 monólitos React, `IndexedDB` e lazy-loading por aba para Android `360px+`.
5. **Fase 4 — Testes, Linting e Escala:** ESLint, Vitest `jsdom` + Testing Library, testes de autorização/concorrência e estrutura para jobs e busca avançada.

---

## J. Critérios de aprovação desta frente

- [ ] **0 endpoints** de IA ou mutação acessíveis sem autenticação válida e validação Zod estrita (`parsed.data`).
- [ ] **0 casos** de `HTTP 409` espúrio após transições de governança ou travas; concorrência otimista atômica comprovada no SQL.
- [ ] **100% das chamadas de IA** roteadas por `LLMProvider` único com delimitação anti-injeção e orçamento diário aplicado.
- [ ] **0 dados multiusuário** compartilhados em arquivos JSON locais (`data/*.json` restrito a fallback dev/teste).
- [ ] **Índices SQL** aplicados em todas as FKs e filtros críticos do `schema.ts`.
- [ ] **0 arquivos acima de ~400–500 linhas** nos domínios refatorados, sem `fetch()` direto em componentes visuais e sem `catch {}` silencioso.
- [ ] **`tsc --noEmit` em modo `strict`**, ESLint e suíte completa (backend + frontend + autorização + regressão) passando com evidência real.

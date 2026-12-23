# Cânone — Relatório Completo do Site (Do Primeiro ao Último Ponto)

Gerado em: `2026-12-23`  
Aplicação: **Cânone** (`metadata.json` -> `name: "Cânone"`)  
URL de desenvolvimento: `https://ais-dev-ycqiz3vvkvucspzn23hvxt-556428617062.us-east5.run.app`  
URL compartilhada: `https://ais-pre-ycqiz3vvkvucspzn23hvxt-556428617062.us-east5.run.app`  
Ambiente de execução: Node.js `v22.24.0` · Express `4.21.2` · React `19.0.1` · Vite `8.3.0` · TypeScript `7.0.2` · PostgreSQL (Drizzle ORM `0.45.4`) · Firebase Auth `13.5.1` · `@google/genai@2.32.0`

> Este documento descreve **exclusivamente o que foi verificado diretamente no código-fonte, no banco de dados PostgreSQL, nos arquivos em `data/`, nas rotas HTTP ao vivo e na sonda real da API Gemini Helium**. Nenhum valor de chave secreta, senha ou token é exibido aqui.

---

## 1. Visão Geral e Propósito

O **Cânone** é um estúdio web full-stack para arquitetura narrativa de franquias verticais (9:16, TikTok/Reels), centralizando em um único ambiente:
- Bíblia da franquia **A Última Tela** (semente, mundo, personagens, trajes, cores, episódios, som, prompts, crônica literária, bloco canônico 1 e dossiê bloco 2).
- Uma bíblia de exemplo secundária (**A Ordem da Brasa Azul**).
- 19 agentes de IA registrados + 19 funções determinísticas de motor local (`server/services/localEngines.ts`).
- Departamentos de Cabelo, Trajes, Ambiente, Elenco Completo, Incoerência & Auto-Correção e Estúdio de Trailer 9:16.
- Central de Integridade com 12 módulos de auditoria determinística.
- Governança de 7 estados persistida em PostgreSQL com versionamento e travas autoritativas.
- Sala ao vivo dos agentes (`AgentsWhatsAppLiveRoom`) conectada a stream SSE real (`/api/v1/agents/live-cycle`).

**Volume total medido (`wc -l`):** `45.322` linhas de código-fonte entre `server.ts`, `server/`, `src/` e `tests/`.

---

## 2. Arquitetura em Diagrama

```text
┌────────────────────────────────────────────────────────────────────────────┐
│ NAVEGADOR (React 19 + Vite 8 + Tailwind CSS 4 + Lucide React)              │
│   ├─ index.html (pt-BR, dark, Fraunces + DM Sans + IBM Plex Mono)          │
│   ├─ src/App.tsx (7 views principais + sync nuvem debounced + localStorage)│
│   ├─ Firebase Auth Client (Google Sign-In -> Bearer ID Token)              │
│   └─ 27 componentes em src/components/ (20 abas no BibleWorkspace)         │
└────────────────────────────────────┬───────────────────────────────────────┘
                                     │ HTTP / JSON / SSE (fetch getReader)
                                     ▼
┌────────────────────────────────────────────────────────────────────────────┐
│ SERVIDOR EXPRESS (server.ts, porta 3000)                                   │
│   ├─ Vite middleware em dev / express.static(dist) em produção             │
│   ├─ Auth middleware (src/middleware/auth.ts -> Firebase Admin)            │
│   ├─ Rotas v1: projects, locks, versions, continuity, governance,          │
│   │            integrity, departments, agents/live-cycle                   │
│   ├─ Rotas Studio: /api/studio/* (meta, templates, agentes, validação)     │
│   ├─ Rotas legadas/raiz: /api/generate-*, /api/refine-pillar,              │
│   │                      /api/audit-script, /api/apply-audit-fix           │
│   ├─ Downloads fixos: /download/FRENTE_01_AUDITORIA_ARQUITETURA.md         │
│   │                   /download/RELATORIO_COMPLETO_SITE.md                 │
│   └─ IA + Motor Local:                                                     │
│        ├─ @google/genai@2.32.0 -> modelo padrão "gemini-helium"            │
│        │   (31 ocorrências de interactions.create em server.ts + server/)  │
│        └─ server/services/localEngines.ts (19 funções determinísticas)     │
└──────────────────┬───────────────────────────────────┬─────────────────────┘
                   │ Drizzle ORM (pg)                  │ fs JSON
                   ▼                                   ▼
┌──────────────────────────────────┐  ┌──────────────────────────────────────┐
│ POSTGRESQL (Cloud SQL)           │  │ ARQUIVOS EM disco (data/)            │
│   12 tabelas relacionais/JSONB   │  │   ├─ canone-studio-store.json (117K) │
│   (projetos, usuários, versões,  │  │   ├─ server-governance.json (2B)     │
│    memória, grafo, governança,   │  │   ├─ server-integrity.json (2B)      │
│    integridade, auditoria)       │  │   └─ server-locks.json (50B)         │
└──────────────────────────────────┘  └──────────────────────────────────────┘
```

---

## 3. Configuração, Scripts e Dependências (`package.json`)

### Scripts
- `npm run dev` -> `tsx server.ts` (porta `3000`, `0.0.0.0`)
- `npm run build` -> `vite build`
- `npm run start` -> `node server.ts`
- `npm run preview` -> `vite preview`
- `npm run clean` -> `rm -rf dist server.js`
- `npm run lint` -> `tsc --noEmit`
- `npm run test` -> `vitest run`
- `npm run audit:visual` -> `playwright test --config=audit/visual/playwright.config.ts`
- `npm run audit:visual:report` -> `node audit/visual/build-artifacts.mjs`

### Dependências principais
- **Runtime**: `@google/genai@^2.4.0` (instalado `2.32.0`), `@tailwindcss/vite@^4.3.3`, `@vitejs/plugin-react@^6.1.1`, `dotenv@^17.2.3`, `drizzle-kit@^0.31.11`, `drizzle-orm@^0.45.4`, `express@^4.21.2`, `firebase@^13.5.1`, `firebase-admin@^14.7.0`, `lucide-react@^0.546.0`, `pg@^8.23.1`, `react@^19.0.1`, `react-dom@^19.0.1`, `supertest@^7.3.2`, `vite@^8.3.0`, `vitest@^5.1.2`, `zod@^4.6.7`.
- **Dev**: `@playwright/test@^1.66.1`, `@types/express`, `@types/node`, `@types/pg`, `@types/react`, `@types/react-dom`, `@types/supertest`, `autoprefixer`, `tailwindcss`, `tsx`, `typescript@^7.0.2`.
- **Overrides**: `"esbuild": "0.28.2"` (versão única em toda a árvore `node_modules`, 0 vulnerabilidades após `npm ci`).

### Variáveis de ambiente referenciadas no código (somente nomes)
- `CANONE_DAILY_AI_LIMIT`
- `FIREBASE_PROJECT_ID`
- `GEMINI_API_KEY` *(confirmada presente apenas no servidor; `grep` em `src/` retornou vazio)*
- `GEMINI_MODEL` *(atualmente `<unset>`, assumindo `'gemini-helium'` por padrão)*
- `GOOGLE_CLOUD_PROJECT`
- `NODE_ENV`
- `PORT` *(padrão `3000`)*
- `SQL_ADMIN_PASSWORD`, `SQL_ADMIN_USER`, `SQL_DB_NAME`, `SQL_HOST`, `SQL_PASSWORD`, `SQL_USER`
- `VITEST`
- Variáveis `import.meta.env.*` em `src/`: nenhuma encontrada.

---

## 4. Banco de Dados PostgreSQL (`src/db/schema.ts`)

Saúde ao vivo verificada em `GET /api/health`:
```json
{"ok":true,"dbMode":"postgresql"}
```

| Tabela | Propósito | Linhas reais medidas |
|---|---|---|
| `users` | Usuários autenticados via Firebase (`uid`, `email`, `role`) | `1` |
| `projects` | Projetos salvos (`id`, `owner_user_id`, `titulo`, `version`, `schema_version`, `locked_pillars`, `bible_json`, `deleted_at`) | `1` |
| `canon_versions` | Histórico de versões do cânone (`conteudo_anterior`, `conteudo_novo`, `estado`) | `2` |
| `memory_entries` | Entradas de memória narrativa canônica | `13` |
| `continuity_edges` | Arestas do grafo de continuidade (origem → relação → destino) | `35` |
| `studio_state_records` | Estado do estúdio em banco (`usage`, `templates`, `activity_log`) | `0` |
| `validation_runs` | Execuções da suíte de validação salvas em banco | `7` |
| `security_audit_events` | Trilha de eventos de segurança e ações | `422` |
| `governance_records` | Registros de governança de 7 estados (`PROPOSTA`, etc.) | `24` |
| `governance_transitions` | Transições de estado da governança | `0` |
| `integrity_project_state` | Estado da Central de Integridade por projeto | `1` |
| `canon_rule_history` | Histórico de alterações de regras canônicas | `9` |

**Projeto existente no PostgreSQL:**
- `id`: `franquia-a-ultima-tela`
- `titulo`: `A Última Tela`
- `version`: `2`
- `schema_version`: `2`
- `updated_at`: `2026-12-23T03:56:10.243Z`

**Arquivos auxiliares em `src/db/`:** `drizzle.config.ts` (29L), `index.ts` (37L), `schema.ts` (212L), `users.ts` (53L), `projectsRepo.ts` (700L), `governanceRepo.ts` (1237L), `integrityRepo.ts` (223L).

---

## 5. Armazenamento em Disco (`data/`)

| Arquivo | Tamanho | Estrutura / Conteúdo resumido |
|---|---|---|
| `data/canone-studio-store.json` | `117.975 B` (`117K`) | `usage` (7 chaves), `activityLog` (`65` registros), `templates` (`5` modelos), `cache` (`2` entradas), `validationRuns` (`14` execuções) |
| `data/server-governance.json` | `2 B` | `{}` (fallback local vazio; governança real está no PostgreSQL) |
| `data/server-integrity.json` | `2 B` | `{}` (fallback local vazio; integridade real está no PostgreSQL) |
| `data/server-locks.json` | `50 B` | `{"proj-db-gov-integration": array(1)}` |

**Métricas de uso acumuladas em `data/canone-studio-store.json`:**
- `totalChamadas`: `26`
- `cacheHits`: `11`
- `erros`: `5`
- `retries`: `4`
- `tokensEstimadosTotal`: `47700`
- `ultimaChamadaEm`: `2026-12-23T10:45:23.341Z`
- `porAgente`: `diretor_cinematografico: 1`, `psicologo: 2`, `continuidade: 6`, `auditor_independente: 1`, `validacao: 16`

**Templates salvos (5):**
1. `tpl-regra-poder` — Matriz de Sistema de Poder & Custo
2. `tpl-auditoria-dupla` — Auditoria em Duas Camadas (Furo + 2ª Verificação)
3. `tpl-traje-3-estagios` — Evolução Visual de Traje em 3 Estágios
4. `tpl-cena-vertical` — Checklist de Episódio Vertical 9:16
5. `tpl-producao-episodio` — Fluxo de Pré-Produção e Trava Visual

**Última execução de validação registrada (`validationRuns[0]`):**
- `runId`: `val-1797957076699` · `modo`: `agentes`
- `resumo`: `aprovada: 3`, `reprovada: 5`, `parcial: 1`, `bloqueada_externa: 0`, `nao_testada: 0`

---

## 6. Todas as Rotas HTTP do Backend

### 6.1. `server.ts` (1.500 linhas)
- `GET /api/health` — status e `dbMode` (`postgresql` ou `local_fallback`)
- `GET /download/FRENTE_01_AUDITORIA_ARQUITETURA.md` — download da auditoria Frente 01
- `GET /download/RELATORIO_COMPLETO_SITE.md` — download deste relatório (adicionado nesta entrega)
- `POST /api/generate-bible` — cria bíblia a partir de semente (IA ou local)
- `POST /api/refine-pillar` (`aiRateLimit`, `optionalAuth`) — refina pilar da bíblia (IA ou local)
- `POST /api/generate-episode-script` (`optionalAuth`) — gera roteiro de episódio (IA ou local)
- `POST /api/generate-chronicle` (`optionalAuth`) — gera crônica literária (IA ou local)
- `POST /api/audit-script` — audita roteiro/bíblia (IA ou local)
- `POST /api/apply-audit-fix` (`aiRateLimit`, `optionalAuth`) — aplica correção de auditoria (IA ou local)
- Static/SPA fallback para `dist/` em produção ou `vite.middlewares` em desenvolvimento

### 6.2. `server/v1Routes.ts` (282 linhas)
- `GET /api/v1/auth/me` (`requireAuth`)
- `GET /api/v1/projects` (`requireAuth`)
- `PUT /api/v1/projects/:id` (`requireAuth`, controle otimista `409`)
- `PUT /api/v1/projects/:id/locks` (`requireAuth`)
- `GET /api/v1/projects/:id/versions` (`requireAuth`)
- `DELETE /api/v1/projects/:id` (`requireAuth`)
- `POST /api/v1/continuity/analyze`

### 6.3. `server/governanceRoutes.ts` (351 linhas)
- `GET /api/v1/projects/:id/governance` (`requireAuth`)
- `POST /api/v1/projects/:id/governance/bootstrap` (`requireAuth`)
- `POST /api/v1/projects/:id/governance/records` (`requireAuth`)
- `POST /api/v1/projects/:id/governance/records/:recordId/transition` (`requireAuth`)
- `POST /api/v1/projects/:id/governance/records/:recordId/reopen` (`requireAuth`)
- `POST /api/v1/projects/:id/governance/records/:recordId/notes` (`requireAuth`)

### 6.4. `server/integrityRoutes.ts` (377 linhas)
- `GET /api/v1/integrity/:projectId`
- `POST /api/v1/integrity/audit`
- `POST /api/v1/integrity/simulate`
- `POST /api/v1/integrity/decision`
- `POST /api/v1/integrity/ai-enrich`

### 6.5. `server/departmentRoutes.ts` (1.337 linhas)
- `POST /api/v1/departments/research-to-design`
- `POST /api/v1/departments/incoherence-sweep`
- `POST /api/v1/departments/apply-patch` (`optionalAuth`)
- `POST /api/v1/departments/apply-patches-batch` (`optionalAuth`, validação Zod `400`, rollback por item via `structuredClone`)
- `POST /api/v1/departments/trailer-assemble`

### 6.6. `server/liveCycleRoutes.ts` (532 linhas)
- `GET /api/v1/agents/live-cycle` (`optionalAuth`, SSE `text/event-stream; charset=utf-8`)
- `POST /api/v1/agents/live-cycle` (`optionalAuth`, SSE `text/event-stream; charset=utf-8`)

### 6.7. `server/studioRoutes.ts` (1.637 linhas)
- `GET /api/studio/meta`
- `POST /api/studio/templates`
- `DELETE /api/studio/templates/:id`
- `POST /api/studio/search`
- `POST /api/studio/run-agent`
- `POST /api/studio/run-squad`
- `POST /api/studio/continuous-audit`
- `POST /api/studio/verify-fix`
- `POST /api/studio/writers-room`
- `POST /api/studio/character-lab`
- `POST /api/studio/visual-consistency`
- `POST /api/studio/research`
- `POST /api/studio/audience-lab`
- `POST /api/studio/production-plan`
- `POST /api/studio/intelligence-hub`
- `GET /api/studio/validation/history`
- `POST /api/studio/validation/run`
- `POST /api/studio/validation/final-audit`

### Outros arquivos de backend
- `server/agentsRegistry.ts` (464L) — catálogo dos 19 agentes
- `server/studioStore.ts` (445L) — persistência JSON, cache, rate limit (`isRateLimitOrQuotaError`, `withRetry`)
- `server/providers/aiProvider.ts` (102L) — `DEFAULT_AI_MODEL`, `LOCAL_FALLBACK_NOTICE`, wrapper de provider
- `server/schemas/contracts.ts` (153L) — contratos Zod
- `server/validationSuite.ts` (1.163L) — suíte funcional interna do estúdio
- `server/services/localEngines.ts` (1.842L) — **19 funções determinísticas exportadas** (abaixo)

---

## 7. Os 19 Agentes Registrados (`GET /api/studio/meta`)

1. `showrunner` — Showrunner IA
2. `roteirista` — Roteirista Profissional IA
3. `editor_literario` — Editor Literário IA
4. `continuidade` — Especialista em Continuidade
5. `psicologo` — Psicólogo de Personagens IA
6. `diretor_cinematografico` — Diretor Cinematográfico IA
7. `diretor_arte` — Diretor de Arte IA
8. `acao` — Especialista em Ação IA
9. `worldbuilding` — Especialista em Construção de Mundos
10. `diversidade` — Consultor de Diversidade e Representação
11. `produtor` — Produtor Executivo IA
12. `comercial` — Analista Comercial IA
13. `pesquisador` — Pesquisador IA
14. `auditor_independente` — Auditor Independente IA
15. `design_diretor` — Diretor de Design & Conceito IA
16. `dept_cabelo` — Depto. de Cabelo & Caracterização Global IA
17. `dept_trajes` — Depto. de Trajes & Comunidades IA
18. `dept_ambiente` — Depto. de Ambiente, Cenografia & Clima IA
19. `dept_incoerencia` — Depto. Chefe da Incoerência & Auto-Correção IA

*(Nota: `squads` retornado por `/api/studio/meta` está vazio `[]`.)*

---

## 8. As 19 Funções do Motor Local Determinístico (`server/services/localEngines.ts`)

1. `clampTextMaxChars` (L46)
2. `buildLocalBibleFromSeed` (L66)
3. `refineLocalPillar` (L358)
4. `buildLocalEpisodeScript` (L421)
5. `buildLocalChronicle` (L499)
6. `runLocalAuditorReport` (L551)
7. `applyLocalAuditFix` (L721)
8. `runLocalSingleAgent` (L760)
9. `runLocalWritersRoom` (L819)
10. `runLocalCharacterDeepAnalysis` (L903)
11. `runLocalCharacterSimulation` (L953)
12. `runLocalVisualReport` (L1004)
13. `runLocalResearchFinding` (L1048)
14. `runLocalAudienceSimulation` (L1126)
15. `runLocalProductionPlan` (L1175)
16. `runLocalIntelligenceHub` (L1253)
17. `buildLocalResearchToDesignPacket` (L1330)
18. `runLocalIncoherenceSweep` (L1476)
19. `assembleLocalTrailer` (L1729)

---

## 9. Frontend: Views, Abas e Componentes (`src/`)

### 7 Views principais (`src/App.tsx`, 617L)
1. `inicio` (`HomeView`)
2. `estudio` (`BibleWorkspace`)
3. `inteligencia` (`IntelligenceHubView`)
4. `metodo` (`MethodView`)
5. `projetos` (`ProjectsView`)
6. `prompts` (`PromptsView`)
7. `agentes_chat` (`AgentsWhatsAppLiveRoom`)

### 20 Abas dentro do `BibleWorkspace.tsx` (1.749L)
- **Grupo `historia`**: `visao` (Visão Geral), `cronica` (Crônica), `canon` (Regras & Dossiê), `mundo` (01. Mundo), `personagens` (02. Personagens), `trajes` (03. Trajes & Merch), `cores` (04. Cores & Luz), `som` (06. Som)
- **Grupo `producao`**: `episodios` (05. Episódios 9:16), `departamentos` (Departamentos & Elenco), `trailer` (Trailer 9:16 (Preview)), `sala` (Sala de Roteiristas), `lab_personagens` (Lab. Personagens), `lab_visual` (Lab. Visual), `prompts` (07. Prompts)
- **Grupo `controle`**: `incoerencia` (Depto. Incoerência), `integridade` (Central 12 Módulos), `auditor` (Auditor IA), `publico` (Público), `memoria` (Memória & Versões)

### Todos os 27 componentes em `src/components/`
`AgentsWhatsAppLiveRoom` (764L), `AudienceLabPanel` (168L), `AuditorPanel` (1.060L), `BibleWorkspace` (1.749L), `CanonBlock1Panel` (426L), `CanonDossierPanel` (585L), `CentralDeIntegridadePanel` (1.437L), `CharacterLabPanel` (467L), `ChroniclePanel` (501L), `DepartmentsStudioPanel` (870L), `GovernanceBadge` (104L), `GovernancePanel` (1.342L), `Header` (309L), `HomeView` (747L), `IncoherenceDepartmentPanel` (481L), `IntelligenceHubView` (1.237L), `KlingScriptAndCouncilTabs` (470L), `MemoryAndVersionsPanel` (752L), `MethodView` (183L), `ProjectsView` (277L), `PromptsView` (168L), `SeedComposer` (226L), `SettingsDrawer` (319L), `TrailerStudioPanel` (1.259L), `ValidationPanel` (285L), `VisualLabPanel` (480L), `WritersRoomPanel` (495L).

### Utilitários em `src/utils/` (12 arquivos)
`centralIntegridadeEngine.ts` (1.767L), `centralIntegridadeSeed.ts` (1.281L), `centralIntegridadeTypes.ts` (583L), `continuityGraph.ts` (258L), `exportMarkdown.ts` (352L), `exportPortability.ts` (113L), `governance.ts` (606L), `governanceMigration.ts` (422L), `homeMetrics.ts` (554L), `projectHydration.ts` (100L), `statusBadges.ts` (106L), `studioVersioning.ts` (405L).

### Autenticação & Tipos
- `src/lib/firebase.ts` (54L) e `src/lib/firebase-admin.ts` (25L)
- `src/middleware/auth.ts` (71L)
- `src/types.ts` (1.062L)

---

## 10. Catálogos e Dados Seminais (`src/data/`)

### Bíblia Principal: **A Última Tela** (`franquia-a-ultima-tela`)
- **Personagens principais (6)**: Caio Nogueira, Lina Duarte, Davi Peixoto, Maya Telles, Téo Amaral, O Sem-Rosto (Henrique Lacerda).
- **Chaves de `trajes`**: `silhuetaCinquentaMetros`, `emblemaIconico`, `paletaDeMateriais`, `assinaturaDeCorDoTraje`, `evolucaoDeTraje`, `produtosVendaveis`.
- **Episódios (6)**:
  1. O Último Minuto de Bateria
  2. A Mão no Chão
  3. O Preço do Calor
  4. O Que Ninguém Vê
  5. A Voz do Sem-Rosto
  6. Fogo Contra Vidro
- **Prompts mestres (4)**: Prompt Mestre de Roteiro (A Última Tela), Prompt de Keyframe 2D (Herói Humano + A Trama), Prompt de Vídeo Kling AI 2D 9:16 (Fogueira vs Torre), Prompt de Model Sheet 2D (Parka Desperto 01 · Casaco I/II/III).
- **Registro Mestre da Central de Integridade (`registroMestre`) — 16 seções**: `versaoCanone`, `atualizadoEm`, `pilaresConsolidados` (13 pilares), `regrasGovernanca` (10 regras), `tecnologiasPulso`, `torreConhecimento`, `poderesOficiais`, `combateEColossos`, `cronologiaGeografia`, `causalidadeTeo`, `filosofiaHenrique`, `elencoComunidades`, `inventarioVisual`, `episodiosPadrao`, `arcosTemporadas`, `originalidade`.

### Catálogos de Departamentos (`src/data/ultimaTelaDepartments.ts`, 899L)
- **Cabelo (`HAIR_CATALOG_GLOBAL` — 12 perfis)**: `hair-caio-messy`, `hair-lina-ponytail`, `hair-davi-curly`, `hair-maya-waves`, `hair-teo-hood`, `hair-cintia-boxbraids`, `hair-locs-escaladores`, `hair-afro-crespo-curto`, `hair-helena-grey-braid`, `hair-beatriz-nurse-bun`, `hair-polidos-buzz`, `hair-lavradores-wrap`.
- **Trajes (`WARDROBE_CATALOG_FULL` — 15 itens)**: Padrão de Ronda (Despertos), Casa das Lanternas Abertas, Os Lavradores do Sul, Escaladores de Vidro, Os Errantes de Pedra, Sobrevivência Familiar, Traje Infantil Adaptado, Uniforme Técnico & Enfermaria, Traje Rasgado de Estrada, Colete de Forja Chamuscado (Davi), Casaco I · Oficina (Caio ep. 1–2), Casaco II · Ponte (Caio ep. 3–5), Casaco III · Égide (Caio ep. 6), Vestimenta Civil Estéril (Culto da Tela), Exoesqueleto Polido (Infantaria da Torre).
- **Ambientes (`ENVIRONMENT_CATALOG_FULL` — 8 cenários)**: Apartamento & Avenida do Dia Zero, Ponte Velha & Base dos Despertos, Estação Norte & Galeria Técnica Alagada, Casa das Lanternas Abertas, Fronteira dos Errantes de Pedra, Lavradores do Sul & Viaduto Seco, Torre de Porcelana / Torre-Semente & Câmara Central, Torres Secas dos Escaladores de Vidro.
- **Elenco Completo (`FULL_CAST_CATALOG` — 16 personagens)**: Caio Nogueira, Lina Duarte, Davi Peixoto, Maya Telles, Téo Amaral, Henrique Lacerda (O Sem-Rosto), Márcia Nogueira, Clara Lacerda, Beatriz Sampaio, Sérgio Mendes, Rafael, Cíntia, Helena, Gabriel, Valdemar Braga, Bárbara Luz.
- **Trailer (`DEFAULT_TRAILER_CLIPS` — 10 clipes padrão)**.

### Storyboard & Conselho Ep. 1
- `src/data/ep1KlingStoryboard.ts` (981L): `6` travas de personagem 2D (`CHARACTER_LOCKS_2D`) e **`50` planos** (`EP1_KLING_STORYBOARD.shots`).
- `src/data/ep1CouncilTranscript.ts` (721L): transcrição do conselho (`EP1_COUNCIL_TRANSCRIPT`) + gerador Markdown.

### Bíblia de Exemplo (`src/data/exampleBible.ts`, 618L)
- `id`: `exemplo-ordem-brasa-azul` — **A Ordem da Brasa Azul** (`4` personagens, `6` episódios, `4` prompts).

### Imagens em `src/assets/images/` (6 arquivos, 4,6 MB)
- `example_costume_study_1797878756503.jpg` (`728K`)
- `example_world_keyframe_1797878755829.jpg` (`801K`)
- `hero_studio_storyboard_1797878755351.jpg` (`800K`)
- `ultima_tela_suit_1797879365764.jpg` (`841K`)
- `ultima_tela_villain_armor_1797879364781.jpg` (`725K`)
- `ultima_tela_world_1797879364993.jpg` (`762K`)

### Anexos em `public/assets/aistudio/` (7 arquivos)
- `A__ltima_Tela___Contradi__es_1-20_711b3149.md` (`12K`)
- `A__ltima_Tela___Contradi__es_1fd70896.md` (`24K`)
- `CANONE_ESPECIFICACAO_MESTRE_RECONSTRUCAO_6c4df5a4.md` (`59K`)
- `canone-agentes-v2_ba07bc06.md` (`66K`) — copiado fielmente para `docs/AGENTES_V2.md`
- `d3ef750b6bc951e1d76fd8e25c8120ba_390604e4.mp4` (`21M`)
- `protocolo_validacao_funcional_canone_f4420ddc.md` (`6.4K`)
- `Screenshot_20261221-172010_f934686b.png` (`251K`)

---

## 11. Documentação (`docs/`) e Testes (`tests/`, `audit/`)

### Documentação
- `docs/CONSTITUICAO_CANONE_V1.md` (`14K`) — **intocada**
- `docs/EVOLUCAO_ARTIGO_V_SETE_ESTADOS.md` (`7.9K`)
- `docs/architecture/INVENTARIO_E_ADRS.md` (`3.3K`)
- `docs/auditorias/FRENTE_01_AUDITORIA_ARQUITETURA.md` (`40K`)
- `docs/AGENTES_V2.md` (`66K`, `1.490` linhas) — cópia fiel de `canone-agentes-v2_ba07bc06.md`
- `docs/RELATORIO_COMPLETO_SITE.md` — este documento

### Testes Vitest (`tests/` — 11 arquivos)
`api.test.ts` (102L), `bloco1-2-fallback-batch.test.ts` (186L), `bloco3-live-cycle.test.ts` (73L), `bloco4-status-badges.test.ts` (89L), `centralIntegridade.test.ts` (289L), `continuity.test.ts` (62L), `departmentsAndTrailer.test.ts` (189L), `governance.test.ts` (417L), `governanceApi.test.ts` (475L), `homeMetrics.test.ts` (308L), `unit.test.ts` (125L).

### Auditoria Visual Playwright (`audit/visual/`)
`README.md` (`2.5K`), `build-artifacts.mjs` (`14K`), `playwright.config.ts` (`2.6K`), `visual-audit.spec.ts` (`24K`).

---

## 12. Diagnóstico Real da Fase 0 (`AGENTES_V2.md`)

### SDK e Ambiente
- `npm ls @google/genai` -> `@google/genai@2.32.0`
- `GEMINI_MODEL` -> `<unset>` (padrão no código: `gemini-helium`)
- `GEMINI_API_KEY` presente no servidor -> `YES`
- `grep -rn "GEMINI_API_KEY" src/` -> `(empty)` (**aprovado**)
- `grep -rn "temperature\|topP\|topK\|top_p\|top_k" server/` -> `(empty)` (**aprovado**)

### Uso de `setTimeout` / `setInterval` (`src/` e `server/`)
- **12 ocorrências em `src/components/`**: apenas temporizadores de UX (feedback de cópia `1800–2000ms` e ocultação de toast `5000–6000ms`). **Zero `setTimeout` de simulação em `AgentsWhatsAppLiveRoom.tsx`.**
- **2 ocorrências em `src/App.tsx`** (L80, L219): debounce do `cloudSyncTimerRef`.
- **2 ocorrências em `server/`**: `server/validationSuite.ts:1034` (espera 3s) e `server/studioStore.ts:309` (backoff exponencial de retry em `withRetry`).

### Chamadas diretas ao modelo (`interactions.create`) — **31 ocorrências**
- `server.ts`: 8 ocorrências (L480, L622, L750, L921, L1124, L1248, L1348, L1423)
- `server/studioRoutes.ts`: 13 ocorrências (L186, L382, L606, L700, L752, L860, L957, L1040, L1109, L1171, L1290, L1421, L1539)
- `server/departmentRoutes.ts`: 6 ocorrências (L396, L446, L506, L761, L949, L1230)
- `server/validationSuite.ts`: 2 ocorrências (L797, L1146)
- `server/integrityRoutes.ts`: 1 ocorrência (L320)
- `server/providers/aiProvider.ts`: 1 ocorrência (L67)

### Resultado Literal da Sonda Real (`npx tsx scripts/sonda.ts`)
Nenhum dado de *A Última Tela* foi enviado; apenas entradas sintéticas.

```text
Sonda Fase 0 | modelo=gemini-helium | chaveConfigurada=sim
OK     texto 11962ms "ok"
OK     pensamento minimal 27007ms "ok"
OK     chamada de função 35650ms ""
OK     saída estruturada 34296ms "{\"idade\": 17}"
OK     imagem 4133ms "Vermelho"
FALHOU busca do Google (esperado falhar no gratuito) 429 429 You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://aistudio.google.com/rate-limit.
```

---

## 13. Descobertas Honestas, Divergências e Pendências

1. **Divergência em `GET /api/studio/meta`**: o endpoint ainda reporta `externalDependencies.googleSearchGrounding.available: true`, embora a sonda real tenha confirmado **HTTP 429** na busca do Google para o plano gratuito.
2. **Formato real do erro 429 na chave atual**: a mensagem retornada pela API no erro da busca do Google foi `429 You exceeded your current quota, please check your plan and billing details...` — sem os termos `PerDay` nem `retryDelay`. Na **Fase 1** (`server/agentes/portaria.ts`), o classificador precisará lidar com esse formato real além de `PerDay`/`retryDelay`.
3. **Política de 429 confirmada para a Fase 1**: o código atual (`server/studioStore.ts`) faz fallback imediato em qualquer 429 (conforme Bloco 1). A decisão registrada para a Fase 1 é esperar e repetir em **429 por minuto** e fazer fallback imediato (com bloqueio até a meia-noite do Pacífico) em **429 por dia**.
4. **Centralização pendente**: existem **31 chamadas diretas** a `interactions.create` espalhadas em 6 arquivos. A unificação via `server/agentes/portaria.ts` faz parte da Fase 1 em diante.
5. **Divisão entre PostgreSQL e JSON local**: `studio_state_records` está com `0` linhas no PostgreSQL; estado de uso, templates, log de atividades, cache e 14 `validationRuns` ainda residem em `data/canone-studio-store.json` (enquanto `validation_runs` no PostgreSQL possui `7` linhas).
6. **Geração de novas imagens em pixel**: indisponível no plano gratuito (`imageGeneration.available: false`). As 6 imagens existentes em `src/assets/images/` são estáticas.
7. **Auditoria visual Playwright (`npm run audit:visual`)**: bloqueada neste sandbox porque o Chromium não está instalado em `~/.cache/ms-playwright` e `audit/visual/playwright.config.ts` aguarda `http://127.0.0.1:4173` com timeout de 60s.
8. **Fases 1 a 9 de `docs/AGENTES_V2.md`**: ainda **não iniciadas**, respeitando o fluxo de uma fase por vez.

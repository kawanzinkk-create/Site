# EVOLUÇÃO CONSTITUCIONAL — ARTIGO V
## Ciclo Universal de 7 Estados de Governança do Cânone

**Documento de Evolução Normativa — Referente à Constituição do Cânone v1.0**  
**Escopo:** Modelo de dados, regras de negócio, persistência PostgreSQL, rotas autenticadas, proteção anti-adulteração, 14 departamentos e interface responsiva.  
**Nota histórica:** O texto original de `docs/CONSTITUICAO_CANONE_V1.md` permanece preservado integralmente sem edições retroativas.

---

## 1. Justificativa

O Artigo V da Constituição do Cânone (Versão 1.0) determina que o sistema distinga formalmente os estados da informação e proteja o conteúdo oficial contra alterações silenciosas ou sobrescritas concorrentes.  
Esta evolução substitui interpretações parciais ou isoladas (tais como flags booleanas simples ou rótulos locais por módulo) por uma **máquina de estados única, autoritativa e auditável**, aplicada de forma uniforme a todos os departamentos do ecossistema.

---

## 2. Os Sete Estados Oficiais e Seus Significados Operacionais

1. **`PROPOSTA`**: Ideia, hipótese ou sugestão ainda não incorporada oficialmente. Pode ser originada por humano ou agente de IA, nunca integra o cânone oficial automaticamente e preserva origem/autoria.
2. **`RASCUNHO`**: Conteúdo em elaboração ativa antes de avaliação formal. Permite edição iterativa mantendo histórico e nunca é tratado como verdade canônica definitiva.
3. **`EM_REVISAO`**: Versão congelada e submetida à avaliação formal (`submittedVersion`, solicitante, data e apontamentos/notas). Impede aprovação silenciosa de versão diferente da efetivamente revisada e bloqueia edição automatizada direta (`HTTP 423`).
4. **`APROVADO`**: Conteúdo formalmente autorizado dentro do escopo vigente (`approvedVersion`, `approvedBy`, `approvedAt`, `approvedSnapshot`). Constitui a fonte canônica oficial para todos os agentes e verificações de continuidade. Aprovação não equivale a imutabilidade absoluta: revisões futuras exigem transição formal para `RASCUNHO` (incrementando `version` enquanto preserva `approvedVersion`) com justificativa obrigatória.
5. **`REJEITADO`**: Conteúdo recusado em avaliação formal mediante justificativa obrigatória. Permanece preservado em histórico e não pode ser reativado silenciosamente; sua retomada exige criação explícita de nova `PROPOSTA` derivada (`derivedFromId`).
6. **`SUBSTITUIDO`**: Conteúdo cuja validade operacional foi superada por outro registro formal (`replacedById` obrigatório e existente no mesmo projeto). Proibido de ser tratado como referência ativa pelos agentes ou pela narrativa.
7. **`ARQUIVADO`**: Conteúdo retirado de circulação ativa preservando histórico integral. Sua reativação exige procedimento explícito de reabertura (`isReopening: true` + justificativa obrigatória) retornando a `RASCUNHO`.

---

## 3. Regras de Transição e Limites da Inteligência Artificial

- **Transições válidas centrais (`ALLOWED_TRANSITIONS`):**
  - `PROPOSTA` → `RASCUNHO`, `EM_REVISAO`, `REJEITADO`, `ARQUIVADO`
  - `RASCUNHO` → `EM_REVISAO`, `REJEITADO`, `ARQUIVADO`
  - `EM_REVISAO` → `APROVADO`, `RASCUNHO`, `REJEITADO`, `ARQUIVADO`
  - `APROVADO` → `RASCUNHO`, `SUBSTITUIDO`, `ARQUIVADO`
  - `REJEITADO` → *(fechado; reabertura apenas gerando nova `PROPOSTA` derivada)*
  - `SUBSTITUIDO` → *(fechado; reabertura apenas gerando nova `PROPOSTA` derivada)*
  - `ARQUIVADO` → `RASCUNHO` *(somente com flag explícita `isReopening` e justificativa)*
- **Proibições absolutas:**
  - Proibidos atalhos diretos (`PROPOSTA → APROVADO`, `RASCUNHO → APROVADO`, etc.).
  - Proibida aprovação autônoma, substituição, arquivamento, rejeição de revisão ou reabertura por agentes de IA (`actorType: 'ia'` recebe `HTTP 403 / AI_FORBIDDEN`). A IA restringe-se a criar/analisar `PROPOSTA` e sugerir melhorias em `RASCUNHO`.
  - Proibida aprovação quando `expectedContentVersion` ou `submittedVersion` diverge da versão vigente (`REVIEW_VERSION_MISMATCH`).
  - Controle de concorrência otimista por `lockVersion` (`HTTP 409 / LOCK_VERSION_CONFLICT`).

---

## 4. Persistência Autoritativa e Segurança

- **Banco PostgreSQL (Cloud SQL + Drizzle ORM):**
  - Tabela `governance_records`: estado atual, versão de conteúdo, versão/snapshot aprovados, metadados de submissão, notas de revisão JSON, vínculo `replaced_by_id` / `derived_from_id` e `lock_version`.
  - Tabela `governance_transitions`: trilha imutável de transições (estado anterior, novo estado, versão envolvida, ator UID/nome/tipo, justificativa, origem e metadados).
  - Registro complementar em `canon_versions` e `security_audit_events`.
- **Rotas autenticadas (`/api/v1/projects/:id/governance*`):**
  - Exigem `Bearer Token` válido (Firebase Auth) e verificação estrita de propriedade do projeto (`ownerUserId`), rejeitando acesso anônimo (`HTTP 401`) e cruzado (`HTTP 403`).
- **Guarda anti-adulteração em rotas de escrita IA:**
  - `/api/refine-pillar` e `/api/apply-audit-fix` consultam o estado autoritativo no servidor (PostgreSQL + ledger do servidor) e bloqueiam com `HTTP 423` qualquer capítulo marcado como `APROVADO` ou `EM_REVISAO`, mesmo que o payload enviado pelo cliente omita travas ou estados.
  - `saveUserProject` nunca aceita estados `APROVADO` forjados pelo cliente.

---

## 5. Migração Conservadora e Preservação de *A Última Tela*

- A narrativa canônica de *A Última Tela* (`src/data/ultimaTelaBible.ts`) permanece 100% preservada sem alteração de conteúdo.
- Nenhum registro existente é promovido automaticamente para `APROVADO` apenas por existir no sistema:
  - Capítulos destravados iniciam em `RASCUNHO`; capítulos explicitamente travados pelo criador iniciam em `EM_REVISAO` com `needsReview: true` (ou conforme trilha conservadora por departamento).
  - Entradas de memória `confirmado` sem trava associada iniciam em `EM_REVISAO` com marcação `Revisão recomendada`.
  - Hipóteses/sugestões antigas iniciam em `PROPOSTA`.
  - Sessões da Sala de Roteiristas com status `aprovada` legado migram para `EM_REVISAO` (`needsReview: true`); `rejeitada` migra para `REJEITADO`.

---

## 6. Integração nos 14 Departamentos e Validação

- Os 14 departamentos previstos no Artigo IV estão mapeados em `GovernanceDepartment` (`central_operacoes`, `projetos_pi`, `biblia`, `personagens`, `mundo`, `narrativa`, `agentes_ia`, `continuidade`, `direcao_arte`, `producao_audiovisual`, `validacao_auditoria`, `administracao_seguranca`, `comercial`, `biblioteca_conhecimento`).
- Os 14 agentes em `server/agentsRegistry.ts` recebem injeção automática do contexto hierárquico de 7 estados (`buildAgentGovernanceContext`), diferenciando `APROVADO` (oficial), `EM_REVISAO`, `RASCUNHO`/`PROPOSTA` (não oficial) e `REJEITADO`/`SUBSTITUIDO` (proibido).
- O motor determinístico (`src/utils/continuityGraph.ts`) sinaliza automaticamente episódios que mencionam registros `REJEITADO` ou `SUBSTITUIDO` (`referencia_registro_obsoleto`).
- A interface (`GovernancePanel.tsx`, `GovernanceBadge.tsx` e integrações nos módulos da Bíblia, Memória, Laboratório Visual, Sala de Roteiristas, Projetos, Auditor e Hub de Inteligência) opera de forma responsiva a partir de `360px` com fallback transparente quando offline/local e sincronização autoritativa com PostgreSQL quando autenticado.

---

## 7. Critérios Objetivos de Aceitação

1. Rejeição de transições proibidas e bloqueio de IA (`AI_FORBIDDEN`) em testes unitários, backend e API.
2. Bloqueio por divergência de versão submetida em revisão e conflito otimista `HTTP 409`.
3. Proteção `HTTP 401` (sem token), `HTTP 403` (outro usuário), e `HTTP 423` contra payload adulterado em rotas de refinamento/correção.
4. Migração conservadora mantendo *A Última Tela* intacta e sem auto-aprovações indevidas.
5. Persistência comprovada em PostgreSQL após recarregamento completo dos dados.

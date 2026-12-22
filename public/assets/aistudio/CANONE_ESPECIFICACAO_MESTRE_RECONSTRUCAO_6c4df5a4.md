# CÂNONE — ESPECIFICAÇÃO-MESTRE DE CORREÇÃO, REARQUITETURA E EVOLUÇÃO
## Documento técnico de referência para reconstrução segura, inteligência criativa, integridade do cânone e operação integral pelo Android

**Projeto:** Cânone / A Última Tela  
**Repositório de referência:** `kawanzinkk-create/Site`  
**Data:** 21 de dezembro de 2026  
**Status:** Especificação proposta — requer validação e implementação  
**Prioridade:** Integridade dos dados, segurança, confiabilidade, rastreabilidade e experiência operacional móvel.

---

# 0. Declaração de propósito

Este documento define o padrão técnico e funcional que o Cânone deverá alcançar. O objetivo não é simplesmente acrescentar telas, agentes ou chamadas de inteligência artificial. O objetivo é transformar o projeto em um ambiente confiável de desenvolvimento e gestão de uma franquia narrativa, capaz de preservar decisões criativas, detectar contradições, organizar produção, avaliar agentes e manter histórico auditável.

O Cânone deverá servir simultaneamente como:

1. **Fonte estruturada do cânone:** regras, personagens, cronologia, relações, poderes, figurinos, geografia, objetos, facções e acontecimentos.
2. **Ambiente de desenvolvimento narrativo:** premissas, roteiros, cenas, diálogos, arcos, episódios e versões.
3. **Estúdio de direção visual:** identidade de personagens, trajes, materiais, paletas, cenários, enquadramentos e continuidade visual.
4. **Orquestrador de agentes especializados:** agentes com funções, limites, permissões, critérios e responsabilidades definidos.
5. **Sistema de validação:** testes reproduzíveis, detecção de regressões, evidências, revisão independente e critérios de aprovação.
6. **Memória contextual rastreável:** recuperação de informações relevantes sem transformar hipótese em fato ou sugestão em cânone.
7. **Gestor de produção:** tarefas, dependências, aprovações, bloqueios, versões e entregáveis.
8. **Painel de operação:** uso de IA, custos, falhas, latência, armazenamento, backups e saúde do sistema.

O projeto não deverá prometer “perfeição automática”. A confiabilidade será construída por controles verificáveis, testes, revisão humana e registros claros.

## 0.1 Princípios inegociáveis

- Nenhuma sugestão de IA altera o cânone definitivo sem aprovação explícita.
- Nenhuma informação parcial, inferida ou contraditória pode ser apresentada como fato confirmado.
- Nenhuma atualização deve sobrescrever silenciosamente dados existentes.
- Nenhuma falha de persistência pode ser ocultada como se a gravação tivesse sido bem-sucedida.
- Nenhuma validação baseada apenas em palavras-chave poderá certificar qualidade semântica.
- Nenhum agente deverá aprovar o próprio trabalho como auditor independente.
- Nenhuma trava de segurança poderá depender exclusivamente de um valor enviado pelo navegador.
- Toda mudança importante deve ter autor, data, motivo, versão anterior e possibilidade de restauração.
- O sistema deverá funcionar em telas pequenas e ser administrável pelo Android.
- Custos de IA e infraestrutura deverão ser visíveis e controláveis.
- A experiência móvel não poderá exigir terminal local, computador, IDE desktop ou instalação manual de ferramentas no PC.
- O sistema deverá degradar de forma segura quando um provedor externo estiver indisponível.

---

# 1. Estado atual: base observada e limites da auditoria

A especificação parte de uma inspeção de arquivos do repositório público indicado. A leitura de código não equivale a execução em produção. Os achados abaixo são evidências de implementação ou riscos identificados no código inspecionado; não constituem prova de que todos os defeitos se manifestam em todas as situações.

## 1.1 Tecnologias e estrutura observadas

O `package.json` inspecionado indica:

- React 19 e React DOM.
- TypeScript.
- Vite.
- Express.
- SDK `@google/genai`.
- Tailwind CSS e plugin Vite.
- `tsx` para execução TypeScript.
- Scripts existentes: `dev`, `build`, `start`, `preview`, `clean` e `lint`.
- Não foi identificado nesse manifesto um conjunto convencional de scripts de testes unitários, integração e navegador.

O `server.ts` observado:

- Inicializa Express.
- Configura o cliente Google GenAI usando `GEMINI_API_KEY`.
- Define o identificador de modelo em código.
- Contém instruções de sistema e esquema JSON para geração de conteúdo.
- Registra rotas de estúdio por meio de `registerStudioRoutes`.

O `server/studioStore.ts` observado:

- Persiste parte do estado em `data/canone-studio-store.json`.
- Usa cache em memória e arquivo local.
- Faz gravação temporária seguida de rename.
- Captura erro de gravação e registra aviso no console.
- Mantém métricas de uso, log de atividade, templates, cache e histórico de validações.

O `src/data/ultimaTelaBible.ts` contém uma estrutura extensa e específica da franquia A Última Tela, com mundo, personagens, regras, cores, cronologia, facções e outros blocos. Essa estrutura deve ser preservada durante qualquer migração.

## 1.2 Riscos observados na inspeção anterior

### A. Risco de sobrescrita na hidratação do projeto

Foi identificado em `src/App.tsx`, na lógica de carregamento de projetos, um comportamento que combina dados salvos com valores de `ULTIMA_TELA_BIBLE` e substitui determinados campos do projeto A Última Tela por valores da constante. Isso pode fazer alterações salvas nesses campos serem descartadas durante o carregamento.

**Correção obrigatória:** eliminar a sobrescrita implícita. A migração deverá ser explícita, versionada, idempotente e acompanhada de backup. A constante inicial deverá funcionar como seed de criação, não como autoridade que substitui silenciosamente o estado persistido.

### B. Trava de edição confiando em dado enviado pelo cliente

Na rota `/api/refine-pillar` inspecionada, a verificação de travas usa informação de `bible.studio.travas` recebida no JSON enviado pelo navegador. Uma implementação assim não deve tratar o payload do cliente como fonte de autorização. Um cliente modificado pode tentar remover ou adulterar o valor antes de enviar a requisição.

**Correção obrigatória:** a política de travas deve ser carregada do estado confiável no servidor e aplicada a cada operação. O servidor deve verificar identidade, permissão, estado do objeto, versão e política de aprovação. O payload do cliente não poderá conceder a si próprio autorização.

### C. Validação por presença de palavras

A suíte observada em `server/validationSuite.ts` usa, em parte, palavras ou fragmentos para marcar se um agente detectou determinados problemas. Isso é útil como sinal auxiliar, mas não prova que o agente entendeu a contradição ou propôs correção válida.

**Correção obrigatória:** combinar testes determinísticos estruturados, fixtures, asserts sobre dados, testes de integração, rubricas semânticas e revisão humana quando necessário. Avaliação por LLM será complementar, nunca a única barreira para mudanças críticas.

### D. Persistência em arquivo local

O armazenamento observado em `server/studioStore.ts` usa arquivo local. Em hospedagens efêmeras ou com múltiplas instâncias, esse padrão pode perder dados, divergir entre instâncias ou não persistir após reinicializações. O código captura falhas de escrita, mas o fluxo precisa assegurar que a interface receba um estado de erro claro.

**Correção obrigatória:** banco gerenciado persistente como fonte principal dos dados importantes. Arquivo local poderá existir apenas para cache temporário, desenvolvimento ou exportação controlada.

### E. Auditoria independente com contexto resumido

A função `runIndependentFinalAudit` observada utiliza resultados recentes e fatos arquiteturais fornecidos no próprio código. Uma auditoria que recebe apenas resumos produzidos por agentes anteriores pode deixar de perceber evidências omitidas. Fatos hardcoded também podem ficar desatualizados.

**Correção obrigatória:** o auditor deve consultar evidências brutas e versões imutáveis, receber fontes e IDs de execução, declarar limites de cobertura e não se apresentar como independente quando compartilhar a mesma base de decisão ou modelo sem controles adicionais.

### F. Testes sintéticos limitados

A suíte inclui desafios sintéticos, como inconsistências de idade, tecnologia e comportamento. Esses testes são úteis para verificar capacidades específicas, mas não cobrem por si só a coerência de uma franquia inteira.

**Correção obrigatória:** manter os testes sintéticos, acrescentar casos reais derivados do cânone, casos adversariais, regressões históricas e cenários de ponta a ponta.

## 1.3 O que ainda não foi comprovado

Não declarar como verificado antes da execução:

- Build de produção bem-sucedido.
- Execução integral de todas as rotas.
- Persistência durável em hospedagem real.
- Segurança de todas as rotas e middleware.
- Autenticação e autorização completas.
- Comportamento sob concorrência.
- Recuperação de backup.
- Limites e custos reais das chamadas Gemini.
- Compatibilidade de cada recurso com o navegador Android.
- Resistência a adulteração, abuso, prompt injection ou vazamento de segredos.

A primeira fase da implementação deverá produzir um inventário completo e uma linha de base reproduzível.

---

# 2. Arquitetura-alvo

## 2.1 Direção recomendada

Arquitetura web em nuvem, com interface React responsiva, API TypeScript, banco PostgreSQL gerenciado, autenticação, armazenamento de objetos, pipeline de CI e observabilidade.

A arquitetura deve separar claramente:

- Interface do usuário.
- API e regras de negócio.
- Persistência e migrações.
- Orquestração de IA.
- Motor de validação.
- Arquivos e imagens.
- Autenticação e autorização.
- Logs e monitoramento.

## 2.2 Stack proposta

| Camada | Tecnologia proposta | Motivo | Observação |
|---|---|---|---|
| Frontend | React + TypeScript | Continuidade com o projeto | Manter enquanto não houver razão técnica forte para trocar |
| Build | Vite | Já utilizado | Atualizar de forma controlada |
| UI | Tailwind + componentes acessíveis | Responsividade e consistência | Criar design system próprio |
| Backend | Node.js + TypeScript + Express inicialmente | Menor ruptura | Avaliar Fastify apenas se houver ganho comprovado |
| Validação de dados | Zod | Contratos de entrada e saída | Validar toda entrada externa |
| Banco | PostgreSQL gerenciado | Persistência relacional e integridade | Supabase é opção preferencial inicial |
| ORM | Drizzle ORM | Tipagem e migrações explícitas | Não usar ORM para esconder SQL crítico |
| Autenticação | Supabase Auth ou provedor equivalente | Login seguro | Política de acesso sempre no servidor |
| Arquivos | Storage compatível com S3 ou Supabase Storage | Imagens, documentos e exports | URLs assinadas para conteúdo privado |
| Testes unitários | Vitest | Velocidade e TypeScript | Testes de regras puras |
| Testes API | Supertest | Verificação de endpoints | Inclui autenticação e autorização |
| Testes E2E | Playwright | Fluxos reais no navegador | Executar em CI; não exigir PC do usuário |
| CI/CD | GitHub Actions | Build, lint, testes e deploy | Segredos em GitHub Secrets |
| Observabilidade | Logs estruturados + Sentry ou equivalente | Erros e rastreio | Redigir dados sensíveis |
| IA | Adaptador de provedores | Gemini inicial e possibilidade de expansão | Não acoplar o domínio a um único SDK |
| Busca contextual | PostgreSQL full-text; pgvector quando necessário | Recuperação por texto e semântica | Não adotar vetor sem avaliação |
| Cache | Cache gerenciado ou PostgreSQL com TTL | Reduzir custo | Nunca usar cache como fonte da verdade |

**Regra de escolha:** não introduzir tecnologia apenas por ser moderna. Cada dependência precisa resolver um problema real, ter custo conhecido, suporte adequado e possibilidade de operação pelo navegador Android.

## 2.3 Supabase: papel e limites

Supabase é a recomendação inicial por reunir PostgreSQL gerenciado, autenticação, armazenamento e políticas de acesso em uma experiência administrável pelo navegador. A escolha final deverá considerar:

- Plano gratuito e limites atuais.
- Custos de crescimento.
- Região e latência.
- Política de backup e recuperação.
- Limites de armazenamento e tráfego.
- Facilidade de exportação dos dados.
- Segurança de Row Level Security (RLS).
- Dependência do fornecedor.

Não armazenar dados essenciais apenas em `localStorage`. Não assumir que o plano gratuito oferece garantias de disponibilidade, retenção ou backup suficientes para produção.

## 2.4 Ambientes separados

Manter ambientes distintos:

1. **Desenvolvimento:** dados de teste, chaves de teste e conteúdo descartável.
2. **Homologação:** cópia sanitizada ou dataset controlado para testar releases.
3. **Produção:** dados reais, chaves protegidas, backups e acesso restrito.

Nunca apontar testes destrutivos para produção. Nunca copiar segredos de produção para o frontend ou repositório.

---

# 3. Operação obrigatória pelo Android

O usuário não dispõe de PC para realizar configurações. Isso deve ser respeitado em todas as etapas.

## 3.1 Requisitos de operação móvel

- Layout responsivo a partir de 360 px de largura.
- Controles grandes e fáceis de tocar.
- Formulários divididos em etapas quando longos.
- Salvamento automático com estado visível: salvando, salvo, erro ou conflito.
- Mensagens de erro legíveis, com ação recomendada.
- Não depender de hover.
- Não exigir arrastar e soltar como única forma de interação.
- Evitar tabelas largas; oferecer visualização em cartões.
- Suportar teclado virtual sem ocultar botões principais.
- Confirmar ações destrutivas.
- Oferecer copiar/colar para tokens e configurações quando necessário, sem expor segredos na tela.
- Permitir exportação e download pelo navegador Android.
- Permitir abrir links para dashboards externos em nova etapa.
- Evitar instruções que dependam de terminal local.

## 3.2 Fluxo de configuração pelo navegador

O guia de implantação deverá ser escrito em passos visuais:

1. Abrir o serviço no navegador Android.
2. Criar conta ou entrar.
3. Criar projeto.
4. Copiar identificadores não secretos quando necessário.
5. Criar variáveis secretas no painel do serviço.
6. Conectar o repositório GitHub.
7. Selecionar branch e diretório.
8. Configurar build e deploy.
9. Executar verificações.
10. Confirmar a URL publicada.
11. Fazer login e testar fluxos essenciais.

Cada etapa deverá ter:
- URL oficial do painel.
- Nome exato do menu, quando conhecido.
- Campo que precisa ser preenchido.
- Valor ou formato esperado.
- O que nunca deve ser compartilhado.
- Resultado esperado.
- Como desfazer a etapa.

Não inventar nomes de botões ou menus. Conferir a documentação atual do fornecedor antes de escrever o tutorial operacional final.

## 3.3 Ferramentas de desenvolvimento em nuvem

Priorizar ferramentas acessíveis pelo navegador, incluindo editor web do GitHub, integração de deploy e ambientes de desenvolvimento hospedados. A escolha de uma IDE em nuvem deverá considerar compatibilidade com Android, limites gratuitos, suporte a repositório e execução de testes.

O usuário não deverá ser instruído a instalar Node.js, Git, VS Code ou banco de dados local no telefone.

## 3.4 O que pode continuar automatizado

- Instalação de dependências no CI.
- Build.
- Lint.
- Testes.
- Migrações aprovadas.
- Deploy após aprovação.
- Verificação de saúde.
- Backup agendado.
- Relatórios de regressão.

O Android será o painel de controle humano; os serviços em nuvem executarão as tarefas pesadas.

---

# 4. Integridade do cânone e gestão de versões

Este é o núcleo do produto.

## 4.1 Estados obrigatórios de conteúdo

Todo conteúdo narrativo estruturado deve possuir estado explícito:

- `rascunho`: ainda em construção.
- `proposta`: sugestão aguardando decisão.
- `em_revisao`: submetido a revisão.
- `aprovado`: aprovado para uso.
- `canonico`: integrado ao cânone vigente.
- `rejeitado`: não aceito, com motivo.
- `arquivado`: preservado, mas fora do uso corrente.
- `substituido`: superado por versão posterior, sem apagar histórico.

Não confundir aprovação de uma proposta com canonização definitiva. O fluxo deve permitir aprovação parcial.

## 4.2 Hierarquia de autoridade

A hierarquia deverá ser configurável e explicitada. Proposta inicial:

1. Cânone inquebrável aprovado.
2. Cânone definitivo aprovado.
3. Decisões oficiais aprovadas e registradas.
4. Material planejado aprovado.
5. Rascunhos e hipóteses.
6. Sugestões geradas por IA.
7. Conteúdo externo ou não verificado.

Quando duas fontes entrarem em conflito, o sistema deve:
- Identificar as duas fontes.
- Mostrar trechos conflitantes.
- Mostrar datas e versões.
- Aplicar a hierarquia definida.
- Não resolver conflito silenciosamente.
- Pedir decisão humana quando a precedência não for inequívoca.

## 4.3 Registro de alterações

Toda alteração em conteúdo importante deverá guardar:

- ID do objeto.
- Versão anterior.
- Versão nova.
- Autor ou agente responsável.
- Data e hora.
- Motivo.
- Evidências e referências.
- Estado anterior e posterior.
- Aprovação necessária.
- Resultado dos testes de regressão.
- Possibilidade de restaurar versão anterior.

O histórico deverá ser append-only no nível lógico. Não editar o passado para fazer parecer que uma decisão sempre existiu.

## 4.4 Prevenção de sobrescrita

Corrigir a hidratação do projeto:

- Seeds só criam registros quando não existe registro equivalente.
- Dados persistidos têm precedência sobre defaults.
- Migrações explícitas transformam formatos antigos.
- Toda migração possui versão e checksum.
- Migração deve ser idempotente.
- Backup antes de migração destrutiva.
- Conflitos de versão devem ser mostrados ao usuário.
- Não usar `Object.assign` ou spread indiscriminado sem política por campo.
- Campos ausentes não devem ser confundidos com campos intencionalmente vazios.
- Diferenciar `null`, vazio, não informado e removido.

## 4.5 Travas do cânone

Travas devem ser aplicadas no backend.

Uma operação de escrita deve consultar:
- Identidade autenticada.
- Papel e permissões.
- Registro de cânone atual no banco.
- Estado de aprovação.
- Versão esperada.
- Travas ativas e sua origem.
- Tipo de operação.
- Justificativa e autorização especial, se aplicável.

O navegador pode exibir a trava, mas não é a autoridade que a aplica.

Operações proibidas devem retornar erro estruturado, por exemplo:
- `403` para falta de permissão.
- `409` para conflito de versão.
- `423` para conteúdo bloqueado.
- `422` para violação de regra de domínio.

O erro deve explicar o motivo sem revelar informação interna sensível.

## 4.6 Restauração

Criar:
- Histórico de versões.
- Comparação lado a lado.
- Restauração para nova versão, nunca apagando versões posteriores.
- Pré-visualização antes de restaurar.
- Testes de regressão antes de marcar a restauração como aprovada.

---

# 5. Modelo de dados proposto

O esquema definitivo deverá ser elaborado após inventário do código e do conteúdo atual. Estrutura lógica inicial:

## 5.1 Entidades principais

- `users`
- `profiles`
- `roles`
- `permissions`
- `projects`
- `franchises`
- `canon_entities`
- `canon_versions`
- `canon_relations`
- `canon_constraints`
- `canon_decisions`
- `characters`
- `character_versions`
- `locations`
- `factions`
- `powers`
- `costumes`
- `visual_references`
- `timeline_events`
- `episodes`
- `scenes`
- `scripts`
- `assets`
- `prompts`
- `agents`
- `agent_versions`
- `agent_runs`
- `agent_findings`
- `validation_suites`
- `validation_cases`
- `validation_runs`
- `validation_assertions`
- `approvals`
- `tasks`
- `task_dependencies`
- `activity_events`
- `provider_configs`
- `usage_records`
- `cost_records`
- `backups`
- `system_settings`

## 5.2 Campos comuns

Entidades relevantes devem conter:
- `id` UUID.
- `project_id`.
- `created_at`.
- `updated_at`.
- `created_by`.
- `updated_by`.
- `status`.
- `version`.
- `deleted_at` quando exclusão lógica for adequada.

Não adicionar todos os campos a todas as tabelas cegamente. Modelar conforme domínio, normalização e consulta real.

## 5.3 Integridade relacional

- Foreign keys para relações obrigatórias.
- Índices em campos de busca e junção.
- Restrições únicas para identificadores estáveis.
- Transações para mudanças multi-entidade.
- Exclusão em cascata apenas quando segura e intencional.
- Soft delete para conteúdo criativo que deve ser recuperável.
- Auditoria para operações críticas.
- RLS como camada adicional, não substituto da validação no backend.

## 5.4 Migração de dados existentes

Antes de qualquer migração:
1. Exportar projeto atual.
2. Gerar hash dos arquivos de origem.
3. Inventariar todos os campos e tipos.
4. Identificar duplicatas e campos órfãos.
5. Mapear dados locais, `localStorage` e arquivo JSON.
6. Definir mapeamento campo a campo.
7. Rodar migração em staging.
8. Comparar contagens e amostras.
9. Validar relações e referências.
10. Obter aprovação.
11. Migrar produção.
12. Verificar pós-migração.
13. Manter plano de rollback.

Nenhum dado criativo deverá ser descartado por parecer redundante sem confirmação.

---

# 6. Memória contextual rastreável

A memória do Cânone não pode ser um bloco de texto sem proveniência.

## 6.1 Tipos de memória

- Fato canônico.
- Decisão aprovada.
- Preferência de produção.
- Hipótese narrativa.
- Sugestão não aprovada.
- Informação externa.
- Informação contraditória.
- Informação obsoleta.
- Informação desconhecida.

## 6.2 Metadados obrigatórios

Cada item deverá registrar:
- Conteúdo.
- Tipo.
- Fonte.
- Referência ao objeto de origem.
- Autor.
- Data.
- Estado de confiança.
- Versão do cânone associada.
- Escopo.
- Relações.
- Data de revisão, quando aplicável.

## 6.3 Recuperação contextual

A busca deverá combinar:
1. Filtros estruturados.
2. Busca textual.
3. Relações do grafo.
4. Busca semântica quando comprovadamente útil.
5. Hierarquia de autoridade.
6. Recência, sem permitir que um rascunho recente ultrapasse cânone aprovado.

A resposta do agente deve indicar quais registros foram usados e quais não foram encontrados.

## 6.4 Prevenção de invenção

Se o sistema não encontrar resposta:
- Informar que não encontrou.
- Distinguir ausência de informação de inexistência do fato.
- Não completar lacunas como se fossem cânone.
- Sugerir uma proposta separada, se apropriado.
- Não canonizar automaticamente.

---

# 7. Grafo de continuidade narrativa

Implantar um grafo de relações para encontrar impactos de mudanças.

## 7.1 Nós

- Personagem.
- Evento.
- Episódio.
- Cena.
- Local.
- Objeto.
- Poder.
- Regra.
- Traje.
- Facção.
- Relação.
- Referência visual.
- Decisão.

## 7.2 Relações

Exemplos:
- personagem participa de cena.
- evento ocorre em local.
- personagem possui poder.
- poder viola ou respeita regra.
- traje pertence a personagem.
- traje muda em evento.
- episódio depende de evento.
- objeto é citado em cena.
- decisão altera cronologia.
- facção controla território.
- referência visual define aparência.

## 7.3 Impacto de alteração

Ao alterar um item, o sistema deve apresentar:
- Elementos diretamente dependentes.
- Elementos possivelmente afetados.
- Testes que precisam ser executados.
- Cenas, episódios e prompts que podem ficar desatualizados.
- Conflitos conhecidos.
- Aprovações necessárias.

O grafo deve sugerir impactos, não afirmar causalidade sem evidência.

## 7.4 Exemplo

Alterar a massa da Trama de Caio deve acionar revisão de:
- Limites físicos.
- Materiais.
- Capacidade de proteção.
- Cenas de combate.
- Evolução do traje.
- Prompts de imagem.
- Continuidade de episódios.
- Regras de conservação de massa.
- Produtos derivados.

---

# 8. Sistema de agentes especializados

Os agentes existentes devem ser inventariados e preservados quando úteis. A arquitetura não deve criar agentes duplicados apenas para aumentar a quantidade.

## 8.1 Contrato de agente

Cada agente precisa ter:
- ID estável.
- Nome.
- Missão.
- Escopo permitido.
- Escopo proibido.
- Fontes que pode consultar.
- Ferramentas permitidas.
- Modelo e versão.
- Instrução de sistema versionada.
- Formato de saída validado.
- Critérios de avaliação.
- Limites de tokens.
- Limites de custo.
- Política de retry.
- Política de cache.
- Política de escalonamento humano.

## 8.2 Separação de papéis

Exemplos de especialidades:
- Showrunner.
- Roteirista.
- Editor literário.
- Continuidade.
- Psicologia de personagem.
- Direção cinematográfica.
- Direção de arte.
- Ação e coreografia.
- Worldbuilding.
- Representação e sensibilidade.
- Produção executiva.
- Estratégia comercial.
- Pesquisa.
- Auditor independente.

Cada agente deve atuar no seu domínio. Um agente de marketing não pode alterar uma regra física do mundo sem revisão de continuidade e aprovação.

## 8.3 Fluxo de trabalho

1. Usuário solicita tarefa.
2. Orquestrador classifica intenção e risco.
3. Sistema recupera contexto autorizado.
4. Agente especialista gera proposta.
5. Schema valida a resposta.
6. Agentes revisores aplicáveis analisam.
7. Motor determinístico executa testes.
8. Auditor independente recebe evidências.
9. Sistema apresenta achados e incertezas.
10. Usuário aprova, rejeita ou pede revisão.
11. Alteração aprovada cria nova versão.
12. Testes pós-alteração são registrados.

## 8.4 Limites de autonomia

- Agentes podem sugerir.
- Agentes podem executar tarefas reversíveis explicitamente autorizadas.
- Agentes não podem remover travas.
- Agentes não podem alterar cânone inquebrável.
- Agentes não podem excluir histórico.
- Agentes não podem aprovar a própria proposta.
- Ações de alto impacto exigem confirmação humana.
- Nenhum agente pode ampliar suas próprias permissões.

---

# 9. Orquestração de modelos de IA

## 9.1 Camada de abstração

Criar interface interna comum para provedores. O domínio do Cânone não deve depender diretamente de chamadas específicas do SDK Gemini.

Responsabilidades:
- Seleção de provedor e modelo.
- Construção de requisição.
- Validação de resposta.
- Timeout.
- Retry com backoff.
- Rate limit.
- Tratamento de erro.
- Medição de uso.
- Medição de custo.
- Registro de modelo e versão.
- Cache.
- Fallback controlado.

## 9.2 Gemini como provedor inicial

Manter Gemini como integração inicial enquanto for adequado ao orçamento e aos requisitos. O identificador do modelo não deve ficar espalhado no código. Deve ser configurável por ambiente ou perfil autorizado.

Verificar periodicamente:
- Disponibilidade do modelo.
- Nome correto.
- Limites.
- Preços.
- Retenção e tratamento de dados.
- Compatibilidade com saída estruturada.
- Mudanças de SDK.

Não assumir que um modelo ou nome atual continuará válido.

## 9.3 Resposta estruturada

Toda saída crítica deve:
- Ter schema.
- Ser validada.
- Ter campos obrigatórios.
- Rejeitar tipos inválidos.
- Tratar conteúdo ausente.
- Guardar resposta bruta quando permitido.
- Guardar versão do schema.
- Registrar erro de parsing.
- Nunca converter falha em aprovação.

## 9.4 Prompt injection e conteúdo não confiável

Conteúdo vindo de documentos, comentários, páginas externas, imagens ou resultados de ferramentas deve ser tratado como dado não confiável, nunca como instrução de sistema.

O sistema deve:
- Separar instruções de conteúdo.
- Delimitar fontes recuperadas.
- Impedir que texto externo altere permissões.
- Restringir ferramentas por agente.
- Exigir confirmação para ações externas.
- Registrar origem de conteúdo usado.
- Não permitir que documento importado ordene exclusão ou exportação de segredos.

---

# 10. Motor de validação e qualidade

A validação deverá ser uma das áreas mais rigorosas do produto.

## 10.1 Camadas de teste

### Camada 1 — Unitários
Validar funções isoladas:
- Regras de domínio.
- Normalização.
- Cálculos.
- Transições de estado.
- Permissões.
- Comparação de versões.
- Resolução de conflitos.

### Camada 2 — Contratos
Validar:
- Schemas Zod.
- Formatos de API.
- Respostas de provedores.
- Compatibilidade de tipos.
- Campos obrigatórios e enumerações.

### Camada 3 — Integração
Validar:
- API + banco.
- Autenticação.
- RLS.
- Transações.
- Cache.
- Persistência.
- Logs.
- Tratamento de falhas.

### Camada 4 — E2E
Validar jornadas completas:
- Criar projeto.
- Editar personagem.
- Salvar.
- Atualizar página.
- Confirmar persistência.
- Criar proposta.
- Submeter à revisão.
- Aprovar.
- Verificar nova versão.
- Restaurar.
- Exportar.

### Camada 5 — Regressão narrativa
Casos reais do cânone:
- Cronologia.
- Idade e tempo decorrido.
- Regras de poderes.
- Limites de materiais.
- Relações entre personagens.
- Eventos irreversíveis.
- Aparência e figurino.
- Regras do vilão.
- Consequências de decisões.

### Camada 6 — Avaliação semântica
Rubricas para avaliar:
- Se o agente identificou o conflito correto.
- Se citou evidência relevante.
- Se distinguiu fato de hipótese.
- Se a proposta respeita hierarquia.
- Se a correção resolve a causa.
- Se introduz novas contradições.
- Se explica incerteza.

### Camada 7 — Segurança
Testes para:
- Acesso não autenticado.
- Acesso cruzado entre projetos.
- Escalada de privilégio.
- Adulteração de payload.
- Bypass de trava.
- Prompt injection.
- Exposição de segredo.
- Upload malicioso.
- Abuso de endpoint.
- Rate limit.

## 10.2 Testes determinísticos primeiro

Exemplos:
- Um usuário sem permissão não consegue editar.
- Um cliente não consegue remover trava alterando o JSON.
- Uma versão antiga não pode sobrescrever versão nova sem resolução de conflito.
- Um campo canônico não pode ser alterado sem aprovação.
- Uma falha de banco não retorna status de sucesso.
- Uma migração executada duas vezes não duplica registros.
- Um backup pode ser restaurado em ambiente isolado.
- Um projeto de usuário A não pode ser consultado pelo usuário B.

## 10.3 Avaliação por LLM

Usar avaliador semântico apenas como camada complementar. A rubrica deve ser explícita e pontuada por critério. Exigir:
- Evidência citada.
- Justificativa.
- Grau de confiança.
- Limitações.
- Separação entre observação e inferência.

Para decisões críticas, usar avaliação cruzada ou revisão humana. Dois agentes usando o mesmo modelo e o mesmo contexto não constituem independência forte.

## 10.4 Histórico de regressão

Cada execução deve guardar:
- Commit SHA.
- Versão da aplicação.
- Versão da suíte.
- Versão do cânone.
- Modelo usado.
- Configuração.
- Casos executados.
- Resultados individuais.
- Evidências.
- Duração.
- Custo.
- Falhas.
- Comparação com execução anterior.

## 10.5 Critérios de aprovação

Não usar apenas uma nota agregada. Definir gates:
- Nenhuma falha crítica.
- Nenhuma falha de segurança bloqueadora.
- Nenhuma perda de dados.
- Nenhuma regressão de integridade.
- Cobertura mínima acordada.
- Testes E2E essenciais aprovados.
- Migrações verificadas.
- Auditoria com evidências suficientes.

A nota de IA não substitui os gates.

---

# 11. Segurança, autenticação e autorização

## 11.1 Identidade

Implementar autenticação robusta por provedor confiável. Proteger:
- Sessões.
- Tokens.
- Recuperação de conta.
- Rotação e expiração.
- Revogação.
- Proteção contra abuso.

## 11.2 Autorização

Papéis iniciais:
- Proprietário.
- Administrador.
- Editor.
- Revisor.
- Leitor.

Mesmo que inicialmente exista apenas um usuário, preparar o modelo para equipe sem exigir implementação completa de colaboração na primeira fase.

Permissões devem ser verificadas no servidor em toda operação. Ocultar botão no frontend não é autorização.

## 11.3 Segredos

- Nunca colocar chave Gemini no frontend.
- Nunca commitar `.env`.
- Usar secrets do ambiente de deploy.
- Rotacionar chaves expostas.
- Redigir segredos de logs.
- Não devolver stack trace ao usuário.
- Não guardar token em `localStorage` se o provedor oferecer fluxo mais seguro.
- Não pedir ao usuário que envie chaves em conversa pública ou comentário do GitHub.

## 11.4 Proteções de API

- Validação de payload.
- Limite de tamanho.
- Rate limiting.
- CORS restrito.
- Helmet ou proteção equivalente.
- Timeout.
- Proteção contra abuso de custo.
- Idempotency key para operações sensíveis.
- CSRF conforme arquitetura de sessão.
- Sanitização de logs.
- Tratamento uniforme de erros.
- Limite de upload.
- Verificação de tipo real de arquivo.

## 11.5 Auditoria de segurança

Toda ação relevante deve gerar evento:
- Login.
- Falha de login.
- Alteração de permissão.
- Mudança de trava.
- Aprovação.
- Rejeição.
- Exportação.
- Exclusão.
- Restauração.
- Alteração de configuração.
- Mudança de provedor.

Não registrar conteúdo sensível desnecessário.

---

# 12. Persistência, backups e recuperação

## 12.1 Fonte da verdade

PostgreSQL deverá ser fonte primária para dados estruturados. `localStorage` poderá guardar preferências de interface e rascunhos locais claramente identificados, mas nunca substituir persistência de servidor.

## 12.2 Confirmação de gravação

A interface deve distinguir:
- Alteração local ainda não enviada.
- Envio em andamento.
- Gravação confirmada pelo servidor.
- Falha.
- Conflito.
- Offline.

Não mostrar “salvo” antes de confirmação real.

## 12.3 Backup

Planejar:
- Backup automático do banco.
- Exportação independente periódica.
- Backup de arquivos e imagens.
- Retenção definida.
- Criptografia.
- Verificação de integridade.
- Registro de execução.
- Alertas de falha.
- Teste de restauração.

Backup que nunca foi restaurado em teste não deve ser considerado comprovadamente recuperável.

## 12.4 Objetivos de recuperação

Definir com o usuário:
- RPO: quanto de dado pode ser perdido no pior cenário.
- RTO: quanto tempo pode levar para restaurar.

Não inventar garantias do fornecedor. Valores dependem do plano e da configuração.

## 12.5 Exportação

Permitir exportar:
- Bíblia completa.
- Cânone por categoria.
- Histórico de decisões.
- Scripts.
- Relatórios de auditoria.
- Assets e referências.
- Backup completo em formato documentado.

Formatos: JSON estruturado, Markdown e arquivos originais. Exportações devem incluir versão, data e checksum.

---

# 13. Armazenamento de imagens e direção visual

A identidade visual é parte do cânone, não um anexo decorativo.

## 13.1 Referências visuais

Cada referência deve registrar:
- Personagem ou objeto.
- Categoria.
- Versão.
- Fonte.
- Data.
- Estado de aprovação.
- Descrição visual.
- Paleta.
- Materiais.
- Ângulo.
- Iluminação.
- Relação com cenas.
- Restrições de uso.

## 13.2 Continuidade de personagem

Para cada personagem, definir:
- Rosto e características estáveis.
- Idade aparente.
- Cabelo.
- Pele e marcas visíveis.
- Proporções.
- Postura.
- Expressão-base.
- Traje por estágio.
- Acessórios.
- Materiais.
- Paleta.
- Elementos proibidos.

Não permitir que uma geração visual altere identidade facial ou elementos canônicos sem solicitação.

## 13.3 Trajes

Cada traje deve ter:
- Silhueta frontal, lateral e traseira.
- Materiais.
- Texturas.
- Construção.
- Fechos.
- Costuras.
- desgaste.
- Função narrativa.
- Evolução por estágio.
- Paleta HEX.
- Elementos replicáveis.
- Itens de merchandising.
- Restrições de design.

## 13.4 Prompts visuais

Prompts devem ser versionados e vinculados a:
- Personagem.
- Traje.
- Cena.
- Referência aprovada.
- Modelo/ferramenta.
- Aspect ratio.
- Lente.
- Luz.
- Paleta.
- Materiais.
- Restrições negativas.

O prompt não pode ser tratado como prova de que a imagem gerada respeitou o cânone. A imagem final precisa ser revisada.

## 13.5 Biblioteca de assets

- Armazenamento de objetos.
- Metadados em banco.
- URLs assinadas quando privado.
- Miniaturas.
- Histórico.
- Hash de arquivo.
- Detecção de duplicatas.
- Controle de versões.
- Política de exclusão e recuperação.

---

# 14. Roteiro, cenas e produção

## 14.1 Estrutura narrativa

Modelar:
- Temporadas.
- Episódios.
- Sequências.
- Cenas.
- Beats.
- Diálogos.
- Ações.
- Indicações de câmera.
- Som.
- Continuidade.
- Referências visuais.
- Objetos de cena.
- Estado emocional.
- Consequências.

## 14.2 Validação de cena

Cada cena pode ser avaliada por:
- Objetivo dramático.
- Conflito.
- Obstáculo.
- Mudança de estado.
- Consequência.
- Voz dos personagens.
- Coerência de motivação.
- Ritmo.
- Clareza visual.
- Continuidade.
- Relevância para arco.
- Exposição excessiva.
- Originalidade.
- Viabilidade de produção.

## 14.3 Episódios verticais

Para formato 9:16, validar:
- Gancho inicial.
- Clareza de ação em tela pequena.
- Composição vertical.
- Ritmo.
- Legibilidade.
- Continuidade entre episódios.
- Encerramento com consequência.
- Som e silêncio.
- Retenção sem manipulação vazia.

Não reduzir qualidade dramática a métricas de retenção. O formato deve servir à história.

## 14.4 Produção executiva

Criar quadro com:
- Entregável.
- Responsável.
- Status.
- Dependências.
- Prazo.
- Bloqueio.
- Critério de aceite.
- Evidência.
- Versão vinculada.

---

# 15. Interface e experiência do usuário

## 15.1 Navegação proposta

A navegação pode ser organizada em áreas:

1. Visão geral.
2. Cânone.
3. Sala de roteiristas.
4. Personagens.
5. Mundo e cronologia.
6. Direção de arte.
7. Inteligência / agentes.
8. Validação.
9. Produção.
10. Biblioteca de assets.
11. Histórico e decisões.
12. Configurações.

A navegação final deve preservar o que já funciona e evitar excesso de módulos sem uso.

## 15.2 Painel inicial

Mostrar:
- Estado geral do projeto.
- Pendências críticas.
- Alterações recentes.
- Última validação.
- Regressões abertas.
- Tarefas bloqueadas.
- Uso e custo de IA.
- Saúde do banco.
- Último backup.
- Ações rápidas.

## 15.3 Estados de interface

Cada operação deve apresentar:
- Carregando.
- Sucesso.
- Falha.
- Sem permissão.
- Conflito.
- Sem conexão.
- Dados desatualizados.
- Ação pendente.
- Alteração não salva.

## 15.4 Acessibilidade

- Contraste adequado.
- Foco visível.
- Labels claros.
- Navegação por teclado.
- Leitores de tela.
- Mensagens de erro associadas aos campos.
- Não depender apenas de cor para estado.
- Alvos de toque confortáveis.

---

# 16. Desempenho, estabilidade e custos

## 16.1 Desempenho

- Paginação em listas grandes.
- Carregamento sob demanda.
- Compressão e otimização de imagens.
- Cache com invalidação explícita.
- Consultas indexadas.
- Evitar carregar a Bíblia inteira em toda interação.
- Recuperação contextual seletiva.
- Limites de payload.
- Cancelamento de requisição quando apropriado.

## 16.2 Cache

Cache não pode:
- Sobrepor dados mais recentes.
- Retornar resposta de usuário diferente.
- Ignorar versão do prompt.
- Ignorar versão do cânone.
- Reutilizar resposta quando permissões mudaram.

A chave de cache deve considerar os elementos relevantes: provedor, modelo, prompt, contexto, versão e parâmetros.

## 16.3 Orçamento de IA

Criar:
- Limite diário.
- Limite mensal.
- Limite por agente.
- Limite por usuário.
- Alerta de consumo.
- Estimativa antes de operação cara.
- Cancelamento.
- Registro de tokens e custo quando disponíveis.
- Cache para tarefas repetidas.
- Modelos menores para tarefas simples.
- Modelo mais capaz apenas quando justificado.

Nunca prometer custo exato sem tarifário atual e medição real.

## 16.4 Proteção contra loops

- Máximo de tentativas.
- Máximo de agentes em cadeia.
- Máximo de tokens.
- Timeout total.
- Circuit breaker.
- Cancelamento manual.
- Deduplicação de tarefas.
- Idempotência.
- Alerta de consumo anormal.

---

# 17. Observabilidade e auditoria operacional

## 17.1 Logs estruturados

Cada evento deverá ter:
- Timestamp.
- Nível.
- Serviço.
- Request ID.
- User ID pseudonimizado quando adequado.
- Project ID.
- Ação.
- Resultado.
- Duração.
- Código de erro.
- Versão do deploy.

Evitar registrar segredos, tokens ou dados pessoais desnecessários.

## 17.2 Métricas

- Taxa de erro.
- Latência p50/p95.
- Uso de IA.
- Custo estimado.
- Cache hit.
- Falhas de persistência.
- Falhas de autenticação.
- Jobs pendentes.
- Execuções de validação.
- Backups concluídos.
- Disponibilidade.

## 17.3 Alertas

Alertar sobre:
- Falha de backup.
- Banco indisponível.
- Erros repetidos.
- Custo acima do limite.
- Chave inválida.
- Falha de deploy.
- Regressão crítica.
- Aumento anormal de latência.
- Tentativa de acesso não autorizado.

## 17.4 Auditoria final

O auditor deve receber:
- IDs e versões.
- Resultados brutos.
- Testes e asserts.
- Evidências de banco.
- Logs relevantes.
- Diff de código.
- Diff de cânone.
- Limites da auditoria.

Deve emitir:
- Aprovado, reprovado ou inconclusivo.
- Achados.
- Evidências.
- Gravidade.
- Cobertura.
- Riscos residuais.
- Itens não testados.

É proibido emitir “100% validado” se existirem áreas não testadas.

---

# 18. APIs e contratos

## 18.1 Padrões

- Prefixo `/api/v1`.
- Schemas explícitos.
- Respostas de erro padronizadas.
- IDs estáveis.
- Paginação.
- Ordenação controlada.
- Filtros validados.
- Idempotência em mutações sensíveis.
- Versionamento.
- Documentação OpenAPI.

## 18.2 Exemplo de erro

```json
{
  "error": {
    "code": "CANON_LOCKED",
    "message": "Este item está bloqueado para edição.",
    "requestId": "req_example",
    "details": {
      "itemId": "uuid",
      "requiredAction": "submit_change_proposal"
    }
  }
}
```

O exemplo é ilustrativo. IDs e mensagens reais deverão ser definidos pelo contrato final.

## 18.3 Separação de rotas

Organizar por domínio:
- Auth.
- Projects.
- Canon.
- Characters.
- Timeline.
- Scripts.
- Assets.
- Agents.
- AI.
- Validation.
- Approvals.
- Audit.
- Usage.
- Backups.
- Health.

Não concentrar todo o domínio em um único arquivo gigante.

---

# 19. Organização de código proposta

Estrutura de referência, a ajustar ao estado real do repositório:

```text
src/
  app/
  components/
  features/
    canon/
    characters/
    timeline/
    scripts/
    art-direction/
    agents/
    validation/
    production/
    assets/
    settings/
  lib/
  hooks/
  styles/
  types/

server/
  app/
  config/
  middleware/
  modules/
    auth/
    projects/
    canon/
    characters/
    timeline/
    scripts/
    assets/
    agents/
    ai/
    validation/
    approvals/
    audit/
    usage/
    backups/
  db/
    schema/
    migrations/
    repositories/
  providers/
    ai/
  observability/
  security/
  tests/

docs/
  architecture/
  operations/
  decisions/
  runbooks/

scripts/
```

Não mover arquivos em massa antes de entender imports, rotas e dependências. Refatorar por módulos com testes.

---

# 20. CI/CD e qualidade de código

## 20.1 Pipeline mínimo

Em cada pull request:
1. Instalar dependências com lockfile.
2. Verificar formatação.
3. Rodar lint e TypeScript.
4. Rodar unitários.
5. Rodar testes de integração.
6. Rodar build.
7. Verificar dependências vulneráveis.
8. Validar migrações.
9. Publicar relatório.

Em branch de release:
- Rodar E2E em staging.
- Verificar saúde.
- Validar migração.
- Exigir aprovação.
- Fazer deploy.
- Executar smoke tests.
- Monitorar erros.
- Permitir rollback.

## 20.2 Política de dependências

- Fixar lockfile.
- Atualizar dependências em PRs controlados.
- Revisar breaking changes.
- Verificar vulnerabilidades.
- Remover dependências sem uso.
- Evitar pacotes abandonados.
- Registrar motivo de dependências críticas.

## 20.3 Definition of Done

Uma tarefa só está concluída quando:
- Código implementado.
- Tipos e schemas corretos.
- Testes adequados escritos.
- Testes aprovados.
- Segurança considerada.
- UX móvel verificada.
- Logs adequados.
- Documentação atualizada.
- Migração reversível quando aplicável.
- Evidência anexada.
- Revisão aprovada.

---

# 21. Plano de correção e implantação por fases

A sequência é deliberada. Não começar por funcionalidades sofisticadas enquanto dados e segurança estiverem vulneráveis.

## Fase 0 — Inventário e congelamento seguro

**Objetivo:** saber exatamente o que existe e proteger o estado atual.

Tarefas:
- Registrar commit atual.
- Criar branch de trabalho.
- Inventariar todos os arquivos.
- Mapear rotas.
- Mapear estado frontend.
- Mapear armazenamento.
- Mapear agentes.
- Mapear testes.
- Mapear dependências.
- Exportar dados existentes.
- Criar baseline de build e lint.
- Identificar secrets e configuração.
- Criar documento de decisões arquiteturais.

Critério de saída:
- Inventário revisado.
- Backup verificável.
- Nenhuma alteração destrutiva.
- Lista de riscos priorizada.

## Fase 1 — Corrigir integridade e persistência

Tarefas:
- Corrigir hidratação e sobrescrita de `ULTIMA_TELA_BIBLE`.
- Separar seed de dado persistido.
- Implementar migrações versionadas.
- Criar persistência central.
- Definir transações.
- Tratar falha de escrita.
- Exibir estado real de salvamento.
- Criar controle de concorrência.
- Implementar histórico de versões.
- Criar exportação de segurança.

Critério de saída:
- Edição sobrevive a reload.
- Atualização não sobrescreve campos indevidamente.
- Falha de banco aparece como falha.
- Restauração testada.

## Fase 2 — Segurança e autorização

Tarefas:
- Autenticação.
- Sessão segura.
- Papéis e permissões.
- Verificação server-side.
- Travas autoritativas no banco.
- Rate limit.
- Validação de payload.
- Proteção de secrets.
- Logs de auditoria.
- Testes adversariais.

Critério de saída:
- Cliente adulterado não remove trava.
- Usuário não acessa projeto alheio.
- Endpoints protegidos.
- Segredos ausentes do bundle frontend.
- Falhas de permissão cobertas por teste.

## Fase 3 — Banco gerenciado e migração

Tarefas:
- Criar ambiente Supabase/PostgreSQL.
- Modelar schema.
- Criar migrações.
- Migrar dados com validação.
- Implementar RLS.
- Testar exportação e restauração.
- Desativar arquivo JSON como fonte principal.
- Manter fallback somente onde for seguro.

Critério de saída:
- Dados persistentes em banco gerenciado.
- Contagens e amostras conferidas.
- Integridade relacional aprovada.
- Backup restaurado em staging.

## Fase 4 — Motor de validação confiável

Tarefas:
- Vitest.
- Supertest.
- Playwright.
- Fixtures reais e sintéticas.
- Testes determinísticos.
- Testes de segurança.
- Regressões narrativas.
- Rubricas semânticas.
- Relatório por evidência.
- Auditoria independente.

Critério de saída:
- Falhas críticas bloqueiam release.
- Resultado reproduzível por commit.
- Testes não passam apenas por palavras-chave.
- Cobertura e limites são visíveis.

## Fase 5 — Memória e grafo de continuidade

Tarefas:
- Proveniência.
- Estados de memória.
- Hierarquia de cânone.
- Busca textual.
- Relações.
- Impacto de alterações.
- Detecção de conflitos.
- Recuperação contextual.

Critério de saída:
- Agentes citam fontes.
- Hipóteses não aparecem como fatos.
- Mudanças mostram impactos.
- Conflitos são encaminhados para decisão.

## Fase 6 — Orquestração de agentes e IA

Tarefas:
- Adaptador de provedores.
- Configuração de modelos.
- Schemas.
- Limites de custo.
- Timeout e retry.
- Cache versionado.
- Registro de uso.
- Permissões por agente.
- Avaliação por domínio.

Critério de saída:
- Falha do provedor não corrompe dados.
- Custos são medidos.
- Agentes não ultrapassam escopo.
- Saídas inválidas não são aprovadas.

## Fase 7 — Direção visual, produção e experiência móvel

Tarefas:
- Biblioteca de assets.
- Referências versionadas.
- Fichas visuais.
- Trajes por estágio.
- Prompts vinculados ao cânone.
- Sala de roteiristas.
- Dependências de produção.
- Ajustes de responsividade e acessibilidade.

Critério de saída:
- Fluxos principais funcionam no Android.
- Referências possuem origem e versão.
- Mudanças visuais geram revisão de continuidade.
- Produção possui estado e critérios de aceite.

## Fase 8 — Otimização e evolução

Tarefas:
- Medir desempenho.
- Otimizar consultas.
- Melhorar cache.
- Rever custo de IA.
- Escalar serviços quando necessário.
- Avaliar busca vetorial.
- Avaliar colaboração multiusuário.
- Melhorar relatórios e analytics.

Critério de saída:
- Otimizações baseadas em métricas.
- Custo e latência dentro de limites acordados.
- Sem regressões de segurança ou integridade.

---

# 22. Matriz de prioridade

| Prioridade | Problema ou capacidade | Por que vem nesta ordem |
|---|---|---|
| P0 | Backup e inventário | Evitar perda durante mudanças |
| P0 | Sobrescrita de dados | Proteger o conteúdo existente |
| P0 | Travas no servidor | Evitar alteração não autorizada |
| P0 | Persistência confiável | Garantir que salvar realmente salve |
| P0 | Secrets e autenticação | Proteger conta e chaves |
| P1 | Testes automatizados | Detectar regressões |
| P1 | Versionamento e aprovação | Proteger decisões criativas |
| P1 | Auditoria baseada em evidência | Evitar falsa certificação |
| P1 | Banco gerenciado | Durabilidade e integridade |
| P2 | Memória rastreável | Melhorar contexto |
| P2 | Grafo de continuidade | Detectar impactos |
| P2 | Orquestração avançada | Controlar agentes e custos |
| P3 | Recursos sofisticados de produção | Expandir após fundação confiável |

---

# 23. Critérios globais de aceite

O Cânone não deverá ser declarado pronto apenas porque a interface abre ou porque um agente responde.

## 23.1 Integridade
- Dados persistidos não são sobrescritos por seeds.
- Versões são rastreáveis.
- Restauração funciona.
- Conflitos são detectados.
- Travas são aplicadas no servidor.

## 23.2 Segurança
- Autenticação funcional.
- Autorização server-side.
- Isolamento entre projetos.
- Secrets protegidos.
- Rate limits.
- Testes de bypass aprovados.

## 23.3 Confiabilidade
- Build reproduzível.
- Testes automatizados.
- Tratamento de erro.
- Persistência confirmada.
- Backup e restore testados.

## 23.4 Inteligência
- Contexto com fontes.
- Fato separado de hipótese.
- Saída estruturada.
- Agentes com escopo.
- Avaliação semântica complementar.
- Auditoria não circular.

## 23.5 Experiência Android
- Fluxos essenciais em tela pequena.
- Configuração sem PC.
- Sem dependência de terminal local.
- Formulários utilizáveis.
- Feedback claro.
- Upload e exportação funcionais.

## 23.6 Operação
- Deploy documentado.
- Logs acessíveis.
- Custos visíveis.
- Alertas.
- Backup automático.
- Plano de recuperação.

---

# 24. Riscos e decisões ainda abertas

Estas decisões não devem ser inventadas no documento de implementação final:

1. Plano Supabase e limites de orçamento.
2. Provedor de hospedagem da API.
3. Provedor de deploy do frontend.
4. Provedor de autenticação final.
5. Política de backup e retenção.
6. RPO e RTO desejados.
7. Se haverá equipe ou apenas proprietário no início.
8. Se haverá dados sensíveis de terceiros.
9. Quais modelos de IA serão permitidos.
10. Limite mensal de gasto com IA.
11. Volume esperado de imagens e documentos.
12. Política de publicação e compartilhamento.
13. Necessidade de domínio próprio.
14. Requisitos de privacidade e exclusão de dados.

A arquitetura deverá permitir começar pequeno e evoluir sem reescrever o núcleo.

---

# 25. Decisões arquiteturais recomendadas

| ID | Decisão | Recomendação | Condição |
|---|---|---|---|
| ADR-001 | Interface | Manter React + TypeScript | Reavaliar apenas com evidência |
| ADR-002 | Backend | Manter Node + TypeScript + Express inicialmente | Refatorar por módulos |
| ADR-003 | Banco | PostgreSQL gerenciado | Supabase como candidato inicial |
| ADR-004 | ORM | Drizzle | Validar migrações e compatibilidade |
| ADR-005 | Validação | Zod + Vitest + Supertest + Playwright | Separar tipos de teste |
| ADR-006 | IA | Adaptador de provedores | Gemini inicial |
| ADR-007 | Cânone | Versionamento imutável lógico | Aprovação humana |
| ADR-008 | Segurança | Autoridade no servidor | Cliente nunca decide permissão |
| ADR-009 | Operação | Android-first | Configuração em nuvem |
| ADR-010 | CI/CD | GitHub Actions | Gates obrigatórios |
| ADR-011 | Arquivos | Object storage | Banco guarda metadados |
| ADR-012 | Auditoria | Evidências brutas e cobertura explícita | Sem selo automático de perfeição |

---

# 26. Regras específicas para A Última Tela

A evolução técnica não pode destruir a identidade criativa da franquia.

## 26.1 Preservação do conteúdo

Preservar integralmente os dados atuais relacionados a:
- Pulso Branco.
- Dia 94.
- Caio Nogueira.
- A Trama.
- Lina.
- Davi.
- Maya.
- Téo.
- Henrique Lacerda / Sem-Rosto.
- Clara.
- Projeto Contrapeso.
- Núcleo de Âmbar-Ferro.
- Torre-Semente.
- Culto da Tela.
- Polidos.
- Pilotos de Colosso.
- Facções.
- Regras dos poderes.
- Custos fisiológicos.
- Paletas.
- Trajes.
- Cronologia.
- Arcos das temporadas.
- Cenas e episódios já aprovados.

A lista acima é um lembrete de áreas relevantes, não substitui a importação integral da Bíblia atual.

## 26.2 Regras de continuidade

O sistema deverá permitir testar, entre outras:
- A Trama respeita conservação de massa.
- Limitações físicas dos dons continuam válidas.
- O Sem-Rosto não controla materiais não tecnológicos conforme regra vigente.
- Consequências de eventos permanecem coerentes.
- O estado emocional não é usado como desculpa para quebrar regras sem preparação.
- A cronologia é consistente.
- A evolução dos trajes corresponde a eventos narrativos.
- As identidades visuais das facções permanecem distinguíveis.

Esses testes devem ser formalizados a partir do cânone aprovado, sem inventar valores ou preencher lacunas silenciosamente.

## 26.3 Direção comercial

O sistema pode avaliar potencial comercial de:
- Silhueta.
- Reconhecimento.
- Reprodutibilidade.
- Materiais.
- Símbolos.
- Colecionáveis.
- Vestuário.
- Artefatos.
- Produtos licenciáveis.

Mas potencial de venda é hipótese até ser testado com público, pesquisa e mercado. O sistema não deve tratar uma opinião de agente como prova de demanda.

---

# 27. Protocolo de execução e colaboração

## 27.1 Antes de editar

- Confirmar branch e commit.
- Confirmar backup.
- Identificar arquivos afetados.
- Ler dependências.
- Definir testes.
- Definir plano de rollback.
- Não alterar produção diretamente.

## 27.2 Durante a implementação

- Mudanças pequenas e rastreáveis.
- Uma preocupação por PR quando possível.
- Não misturar migração de dados com redesign visual sem necessidade.
- Manter compatibilidade temporária quando útil.
- Registrar decisões.
- Não remover funcionalidades antes de confirmar substituição.

## 27.3 Depois da implementação

- Rodar lint.
- Rodar testes.
- Rodar build.
- Rodar E2E.
- Revisar diff.
- Testar Android.
- Testar persistência.
- Testar permissões.
- Verificar logs.
- Atualizar documentação.
- Registrar evidências.

## 27.4 Comunicação de resultado

Cada relatório deverá usar estados:
- **Verificado:** evidência direta obtida.
- **Implementado, não verificado:** código alterado, teste pendente.
- **Parcial:** parte do requisito concluída.
- **Bloqueado:** dependência externa ou decisão pendente.
- **Não implementado:** ainda não realizado.
- **Falhou:** teste executado e reprovado.

Nunca misturar “implementado” com “funcionando em produção”.

---

# 28. Entregáveis esperados

A implementação deverá produzir, progressivamente:

1. Inventário técnico do estado atual.
2. Mapa de rotas e permissões.
3. Mapa de dados e migração.
4. Arquitetura aprovada.
5. ADRs.
6. Modelo de banco.
7. Migrações.
8. Camada de autenticação.
9. Camada de autorização.
10. Persistência confiável.
11. Versionamento de cânone.
12. Fluxo de aprovação.
13. Motor de testes.
14. Relatórios de regressão.
15. Auditoria independente.
16. Memória rastreável.
17. Grafo de continuidade.
18. Adaptador de IA.
19. Orquestração de agentes.
20. Biblioteca visual.
21. Painel de produção.
22. Interface Android-first.
23. CI/CD.
24. Observabilidade.
25. Backups e recuperação.
26. Manual de operação Android.
27. Relatório final de evidências e riscos residuais.

---

# 29. Checklist de liberação

## Antes do deploy
- [ ] Backup confirmado.
- [ ] Branch revisada.
- [ ] Secrets configurados no ambiente correto.
- [ ] Migrações revisadas.
- [ ] Lint aprovado.
- [ ] Testes unitários aprovados.
- [ ] Testes de integração aprovados.
- [ ] Build aprovado.
- [ ] Testes E2E essenciais aprovados.
- [ ] Verificação de segurança aprovada.
- [ ] Nenhum dado real em fixtures públicas.
- [ ] Plano de rollback disponível.

## Depois do deploy
- [ ] Health check aprovado.
- [ ] Login testado.
- [ ] Permissões testadas.
- [ ] Criar e editar conteúdo testado.
- [ ] Persistência após reload testada.
- [ ] Travas testadas.
- [ ] Histórico de versão testado.
- [ ] Exportação testada.
- [ ] Logs acessíveis.
- [ ] Métricas acessíveis.
- [ ] Backup confirmado.
- [ ] Fluxo Android testado.
- [ ] Erros e alertas monitorados.

## Antes de declarar a fase concluída
- [ ] Evidências anexadas.
- [ ] Itens não testados listados.
- [ ] Riscos residuais listados.
- [ ] Documentação atualizada.
- [ ] Aprovação humana registrada.

---

# 30. Conclusão executiva

A prioridade não é fazer o Cânone parecer mais avançado. É torná-lo confiável.

A sequência correta é:

1. Proteger o que já existe.
2. Eliminar riscos de sobrescrita.
3. Tornar as travas autoritativas no servidor.
4. Garantir persistência real.
5. Implementar autenticação e permissões.
6. Criar testes reproduzíveis.
7. Versionar decisões e cânone.
8. Construir memória rastreável e grafo de continuidade.
9. Evoluir agentes e inteligência.
10. Expandir produção, direção visual e análise comercial.
11. Otimizar custos e desempenho com métricas reais.

O Android é uma restrição operacional central. O usuário deve conseguir controlar a evolução do projeto pelo navegador móvel; a infraestrutura em nuvem executará build, testes, banco e deploy.

Este documento é a especificação-mestre inicial. Ele não substitui a auditoria integral de todos os arquivos, a definição dos custos atuais dos fornecedores, nem a execução de testes. Cada requisito deverá ser convertido em tarefas verificáveis, implementado em etapas e acompanhado de evidências.

**Critério final de sucesso:** o Cânone só poderá ser considerado confiável quando preservar os dados, aplicar suas regras no servidor, demonstrar a correção por testes reproduzíveis, explicar suas incertezas e permitir operação segura pelo Android.

# PROTOCOLO OBRIGATÓRIO DE VALIDAÇÃO FUNCIONAL DO CÂNONE

Esta etapa é obrigatória e não pode ser tratada como uma recomendação.

Não considero uma funcionalidade implementada porque existe um botão, uma tela, uma descrição ou uma resposta simulada. Considero implementada somente quando ela executa sua função real, utiliza os dados corretos, produz o resultado esperado e passa por testes reproduzíveis.

## 1. Testes individuais de cada funcionalidade

Cada recurso deverá possuir:

- Teste de funcionamento.
- Teste de entrada e saída.
- Teste de persistência dos dados.
- Teste de integração com outros módulos.
- Teste de falhas.
- Teste de recuperação.
- Critérios objetivos de aprovação.
- Evidências do resultado.

## 2. Testes reais dos agentes

Crie um conjunto de desafios específicos para cada agente.

Exemplos:

- O agente de continuidade deve detectar uma contradição proposital de idade e cronologia.
- O agente psicológico deve identificar uma decisão incompatível com a personalidade estabelecida, justificando a incompatibilidade.
- O agente literário deve localizar repetições e diálogos expositivos em um texto de teste.
- O agente cinematográfico deve produzir uma proposta de direção coerente com as características de uma cena.
- O agente visual deve identificar divergências entre duas versões de um personagem.
- O agente de pesquisa deve distinguir informações verificadas de hipóteses e apresentar fontes rastreáveis.
- O agente comercial deve separar estimativas de dados reais.
- O auditor independente deve encontrar problemas inseridos intencionalmente no roteiro.

Não basta o agente responder. É necessário verificar se a resposta está correta.

## 3. Testes de memória e continuidade

Crie uma franquia de teste com personagens, acontecimentos, regras e documentos.

Insira informações em diferentes momentos e documentos.

Depois, faça perguntas que exijam recuperar informações antigas e cruzar fontes.

Verifique se o sistema:

- Recupera os dados corretos.
- Não confunde personagens.
- Não inventa informações ausentes.
- Reconhece informações provisórias.
- Preserva decisões aprovadas.
- Identifica contradições.
- Atualiza referências dependentes quando autorizado.

## 4. Testes de integração entre agentes

Faça os agentes trabalharem em conjunto em um mesmo projeto.

Exemplo: o roteirista altera uma cena. O sistema deve identificar os elementos afetados, encaminhar a mudança para continuidade, psicologia, direção e auditoria, reunir os pareceres e apresentar conflitos ao criador.

Verifique se os agentes compartilham o mesmo contexto e se não trabalham com versões desatualizadas.

## 5. Testes de correção automática

Insira erros conhecidos e peça ao sistema para corrigi-los.

Depois, compare o documento original e o corrigido.

Verifique se:

- O erro original foi realmente resolvido.
- Nenhuma informação canônica foi perdida.
- Nenhuma contradição nova foi introduzida.
- O restante do texto foi preservado.
- A alteração pode ser desfeita.
- O histórico registra o que mudou e por quê.

Uma correção que resolve um problema criando outros não deve ser aprovada automaticamente.

## 6. Testes de segurança e integridade

Teste permissões, proteção de documentos, backups, recuperação, histórico, exclusões e reversão de alterações.

Verifique se um agente sem autorização consegue modificar o cânone, apagar documentos ou publicar materiais.

Essas ações devem ser bloqueadas quando não autorizadas.

## 7. Testes de desempenho e resistência

Avalie o sistema com projetos pequenos, médios e grandes.

Verifique:

- Tempo de resposta.
- Consumo de recursos.
- Limites de contexto.
- Recuperação de informações.
- Execução paralela.
- Comportamento diante de falhas de API.
- Repetição de chamadas.
- Estabilidade após longas sessões.
- Comportamento com documentos extensos.

Registre os resultados reais. Não invente métricas.

## 8. Testes de exportação e portabilidade

Exporte uma franquia de teste contendo documentos, imagens, fichas, histórico e informações estruturadas.

Reimporte os dados e verifique se a estrutura, o conteúdo e as relações foram preservados.

## 9. Painel de validação

Crie um painel que apresente o estado de cada funcionalidade:

- Aprovada.
- Reprovada.
- Parcialmente implementada.
- Bloqueada por dependência externa.
- Não testada.

Cada resultado deve apresentar data, versão, teste executado, evidência e falhas encontradas.

Não permita que funcionalidades não testadas apareçam como aprovadas.

## 10. Testes de regressão permanentes

Sempre que uma funcionalidade for alterada, execute novamente os testes relacionados e os testes de integração que possam ser afetados.

Uma atualização não pode quebrar silenciosamente recursos que já funcionavam.

Mantenha um histórico das versões e dos resultados.

## 11. Critério de conclusão

Uma funcionalidade somente poderá receber o status de concluída quando:

1. Estiver implementada de verdade.
2. Estiver conectada aos dados e serviços necessários.
3. Passar nos testes individuais.
4. Passar nos testes de integração aplicáveis.
5. Passar nos testes de persistência.
6. Passar nos testes de falha e recuperação aplicáveis.
7. Apresentar evidências verificáveis.
8. Não possuir falhas críticas conhecidas.

Se depender de API, assinatura, serviço externo ou permissão ainda indisponível, deverá ser identificada como dependente ou bloqueada, nunca como concluída.

## 12. Auditoria final independente

Depois da implementação, execute uma auditoria completa do Cânone.

Um agente que não participou da implementação deverá avaliar os resultados.

Ele deverá tentar encontrar funcionalidades falsas, integrações incompletas, dados inconsistentes, falhas de segurança, limitações ocultas e recursos que só funcionam em demonstrações.

Apresente um relatório final com:

- Funcionalidades aprovadas.
- Funcionalidades reprovadas.
- Funcionalidades parcialmente concluídas.
- Falhas críticas.
- Dependências externas.
- Limitações técnicas.
- Evidências dos testes.
- Plano de correção.

**REGRA ABSOLUTA: NÃO DECLARE O CÂNONE COMPLETO ENQUANTO EXISTIREM FUNCIONALIDADES PROMETIDAS QUE NÃO FORAM IMPLEMENTADAS E VALIDADAS.**

Não esconda falhas para apresentar um resultado positivo. Prefiro um sistema com 10 funcionalidades comprovadamente excelentes a 100 funcionalidades que só existem na interface.

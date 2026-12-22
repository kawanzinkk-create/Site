# Auditoria Visual Automatizada — Cânone 1.0

Infraestrutura isolada com **Playwright (Chromium)** e **GitHub Actions** para auditar visual e funcionalmente a interface do Cânone sem depender de capturas manuais nem instalação de navegador no Google AI Studio ou no Android.

## Dimensões auditadas
- `360×800` — Android compacto
- `375×812` — Mobile padrão
- `390×844` — Mobile moderno
- `768×1024` — Tablet retrato
- `1280×720` — Desktop HD
- `1440×900` — Desktop amplo

## Política de segurança e dados
- Executa **somente** contra build local isolado (`vite preview --host 127.0.0.1 --port 4173`).
- Bloqueia por padrão qualquer `AUDIT_BASE_URL` externo, salvo autorização expressa (`ALLOW_EXTERNAL_AUDIT=true`).
- Não usa `GEMINI_API_KEY`, credenciais de banco de dados nem contas reais.
- Sanitiza parâmetros sensíveis (`key`, `token`, `secret`, `auth`, `password`, `sig`) antes de gravar logs de rede.
- Preserva o estado real padrão da aplicação (sem fixtures injetadas). Capturas futuras de fixtures deverão ficar separadas em `screenshots/fixtures/`.

## Estrutura do artefato `canone-visual-audit.zip`
- `screenshots/real/<viewport>/home-fold.png` — primeira dobra
- `screenshots/real/<viewport>/home-full.png` — página inteira
- `screenshots/real/<viewport>/section-*.png` — seções individuais da página inicial
- `screenshots/real/<viewport>/mobile-menu-open.png` — menu móvel aberto (`< 1024px`)
- `screenshots/real/<viewport>/settings-open.png` — painel de configurações aberto
- `contact-sheet.png` — folha de contato consolidada
- `report/audit-report.html` — relatório visual legível no celular
- `report/audit-report.json` — relatório estruturado completo
- `report/playwright-html/` — relatório nativo do Playwright
- `logs/browser-console.jsonl` — console e `pageerror`
- `logs/network.jsonl` — requisições e falhas HTTP (`>= 400`)
- `logs/test-results.json` — resultado bruto dos testes
- `logs/summary.txt`, `logs/build.log`, `logs/playwright.log`, `logs/report-builder.log`

## Como executar pelo Android (GitHub)
1. Sincronize o projeto com seu repositório no GitHub.
2. Abra o repositório no navegador ou app do GitHub no Android.
3. Toque em **Actions** → **Cânone — Auditoria Visual Automatizada**.
4. Toque em **Run workflow** (opcionalmente marque *Incluir capturas extras*).
5. Ao concluir, abra a execução para ver o **Resumo** na própria página e baixe o artefato **`canone-visual-audit-<número>`** (`.zip`).

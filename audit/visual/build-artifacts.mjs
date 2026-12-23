import fs from 'fs';
import path from 'path';

const RESULTS_ROOT = path.resolve(process.cwd(), 'audit-results');
const DATA_DIR = path.join(RESULTS_ROOT, 'data');
const REPORT_DIR = path.join(RESULTS_ROOT, 'report');
const LOGS_DIR = path.join(RESULTS_ROOT, 'logs');
const SCREENSHOTS_DIR = path.join(RESULTS_ROOT, 'screenshots', 'real');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(REPORT_DIR, { recursive: true });
fs.mkdirSync(LOGS_DIR, { recursive: true });
fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });

function loadViewportPayloads() {
  if (!fs.existsSync(DATA_DIR)) return [];
  const files = fs.readdirSync(DATA_DIR).filter((f) => f.endsWith('.json'));
  const order = ['mobile-360', 'mobile-375', 'mobile-390', 'tablet-768', 'desktop-1280', 'desktop-1440'];
  const items = [];
  for (const file of files) {
    try {
      items.push(JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf-8')));
    } catch (err) {
      console.warn(`Payload inválido ignorado (${file}):`, err instanceof Error ? err.message : err);
    }
  }
  return items.sort((a, b) => {
    const ia = order.indexOf(a.viewportName);
    const ib = order.indexOf(b.viewportName);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function imageToDataUri(relPath) {
  const abs = path.join(RESULTS_ROOT, relPath);
  if (!fs.existsSync(abs)) return '';
  const b64 = fs.readFileSync(abs).toString('base64');
  return `data:image/png;base64,${b64}`;
}

async function generateContactSheet(viewports) {
  const preferredOrder = ['home-fold.png', 'mobile-menu-open.png', 'settings-open.png', 'home-full.png'];
  const tiles = [];

  for (const vp of viewports) {
    for (const fileName of preferredOrder) {
      const cap = (vp.captures || []).find((c) => c.file.endsWith(`/${fileName}`));
      if (!cap) continue;
      const uri = imageToDataUri(cap.file);
      if (!uri) continue;
      tiles.push({
        label: `${vp.effectiveViewport.width}×${vp.effectiveViewport.height} · ${cap.label.replace(/^\d+px\s*·\s*/, '')}`,
        uri,
        fullPage: fileName === 'home-full.png',
        overflow: vp.documentSize.overflowXDelta > 1,
      });
    }
  }

  if (tiles.length === 0) return false;

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 32px;
    background: #0e0e10;
    color: #f4f1ea;
    font-family: system-ui, -apple-system, sans-serif;
  }
  header {
    border-bottom: 1px solid rgba(255,255,255,0.12);
    padding-bottom: 16px;
    margin-bottom: 24px;
    display: flex;
    justify-content: space-between;
    align-items: baseline;
  }
  h1 { margin: 0; font-size: 26px; font-weight: 600; }
  .accent { color: #d4a14b; }
  .meta { font-size: 12px; color: #9c9a93; font-family: ui-monospace, monospace; }
  .grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 18px;
  }
  .card {
    border: 1px solid rgba(255,255,255,0.12);
    border-radius: 6px;
    background: #161619;
    overflow: hidden;
  }
  .card.warn { border-color: #e07a6b; }
  .thumb {
    width: 100%;
    height: 360px;
    background: #0e0e10;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    overflow: hidden;
    border-bottom: 1px solid rgba(255,255,255,0.08);
  }
  .thumb img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    object-position: top center;
  }
  .caption {
    padding: 10px 12px;
    font-size: 11px;
    color: #d8d4cb;
    font-family: ui-monospace, monospace;
    line-height: 1.4;
  }
</style>
</head>
<body>
  <header>
    <h1><span class="accent">◆</span> Cânone — Contact Sheet Visual</h1>
    <div class="meta">${escapeHtml(new Date().toISOString())} · ${tiles.length} capturas</div>
  </header>
  <div class="grid">
    ${tiles
      .map(
        (t) => `<figure class="card ${t.overflow ? 'warn' : ''}">
          <div class="thumb"><img src="${t.uri}" alt="${escapeHtml(t.label)}" /></div>
          <figcaption class="caption">${escapeHtml(t.label)}</figcaption>
        </figure>`
      )
      .join('')}
  </div>
</body>
</html>`;

  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
    await page.setContent(html, { waitUntil: 'load' });
    await page.screenshot({
      path: path.join(RESULTS_ROOT, 'contact-sheet.png'),
      fullPage: true,
    });
    return true;
  } finally {
    await browser.close();
  }
}

function buildHtmlReport(consolidated) {
  const rows = consolidated.viewports
    .map((vp) => {
      const checksPassed = vp.functionalChecks.filter((c) => c.passed).length;
      const checksTotal = vp.functionalChecks.length;
      const critCount = vp.responsiveIssues.filter((i) => i.severity === 'critico').length;
      const warnCount = vp.responsiveIssues.filter((i) => i.severity === 'aviso').length;

      const issueList =
        vp.responsiveIssues.length === 0
          ? '<p class="ok">Nenhuma inconsistência responsiva detectada.</p>'
          : `<ul>${vp.responsiveIssues
              .map(
                (i) =>
                  `<li class="${i.severity}"><strong>[${escapeHtml(i.category)}]</strong> ${escapeHtml(
                    i.label
                  )} — ${escapeHtml(i.detail)}</li>`
              )
              .join('')}</ul>`;

      const checkList = `<ul>${vp.functionalChecks
        .map(
          (c) =>
            `<li class="${c.passed ? 'ok' : 'critico'}">${c.passed ? 'PASS' : 'FAIL'} · <strong>${escapeHtml(
              c.name
            )}</strong> — ${escapeHtml(c.detail)}</li>`
        )
        .join('')}</ul>`;

      return `<section class="vp">
        <div class="vp-head">
          <h2>${escapeHtml(vp.viewportName)} (${vp.effectiveViewport.width}×${vp.effectiveViewport.height}px)</h2>
          <span class="mono">Doc: ${vp.documentSize.scrollWidth}×${vp.documentSize.scrollHeight}px · Overflow X: +${vp.documentSize.overflowXDelta}px · Header: ${vp.stickyHeaderHeightPx}px (${vp.stickyHeaderPercent}%)</span>
        </div>
        <div class="stats">
          <span>Testes funcionais: <strong>${checksPassed}/${checksTotal}</strong></span>
          <span>Críticos: <strong class="${critCount ? 'critico' : 'ok'}">${critCount}</strong></span>
          <span>Avisos: <strong class="${warnCount ? 'aviso' : 'ok'}">${warnCount}</strong></span>
          <span>Erros JS: <strong class="${vp.pageErrorsCount + vp.consoleErrorsCount ? 'critico' : 'ok'}">${vp.pageErrorsCount + vp.consoleErrorsCount}</strong></span>
          <span>HTTP ≥400: <strong class="${vp.failedRequestsCount ? 'critico' : 'ok'}">${vp.failedRequestsCount}</strong></span>
        </div>
        <h3>Verificações funcionais</h3>
        ${checkList}
        <h3>Achados responsivos</h3>
        ${issueList}
      </section>`;
    })
    .join('');

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Cânone — Relatório de Auditoria Visual</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 20px; background: #0e0e10; color: #f4f1ea; font-family: system-ui, -apple-system, sans-serif; line-height: 1.5; }
  .wrap { max-width: 1120px; margin: 0 auto; }
  h1 { margin: 0 0 6px; font-size: 28px; }
  h2 { margin: 0; font-size: 18px; }
  h3 { margin: 16px 0 6px; font-size: 13px; text-transform: uppercase; letter-spacing: 0.08em; color: #9c9a93; }
  .accent { color: #d4a14b; }
  .mono { font-family: ui-monospace, monospace; font-size: 12px; color: #9c9a93; }
  .summary { display: grid; grid-template-columns: repeat(auto-fit,minmax(160px,1fr)); gap: 12px; margin: 20px 0 28px; }
  .tile { background: #161619; border: 1px solid rgba(255,255,255,0.12); border-radius: 6px; padding: 14px; }
  .tile strong { display: block; font-size: 24px; color: #f4f1ea; margin-top: 4px; }
  .vp { background: #161619; border: 1px solid rgba(255,255,255,0.12); border-radius: 6px; padding: 18px; margin-bottom: 18px; }
  .vp-head { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 10px; }
  .stats { display: flex; flex-wrap: wrap; gap: 16px; margin-top: 12px; font-size: 13px; color: #d8d4cb; }
  ul { margin: 6px 0 0; padding-left: 18px; font-size: 13px; }
  li { margin-bottom: 4px; }
  .ok { color: #7db88e; }
  .aviso { color: #d4a14b; }
  .critico { color: #e07a6b; }
  footer { margin-top: 28px; font-size: 12px; color: #9c9a93; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 12px; }
</style>
</head>
<body>
  <div class="wrap">
    <h1><span class="accent">◆</span> Cânone — Relatório de Auditoria Visual Automatizada</h1>
    <p class="mono">Gerado em ${escapeHtml(consolidated.generatedAt)} · Origem dos dados: ${escapeHtml(consolidated.dataSource)}</p>
    <div class="summary">
      <div class="tile"><span class="mono">Viewports testados</span><strong>${consolidated.totals.viewports}</strong></div>
      <div class="tile"><span class="mono">Capturas geradas</span><strong>${consolidated.totals.captures}</strong></div>
      <div class="tile"><span class="mono">Checks funcionais OK</span><strong>${consolidated.totals.checksPassed}/${consolidated.totals.checksTotal}</strong></div>
      <div class="tile"><span class="mono">Falhas críticas</span><strong class="${consolidated.totals.criticalIssues ? 'critico' : 'ok'}">${consolidated.totals.criticalIssues}</strong></div>
      <div class="tile"><span class="mono">Avisos responsivos</span><strong class="${consolidated.totals.warnings ? 'aviso' : 'ok'}">${consolidated.totals.warnings}</strong></div>
      <div class="tile"><span class="mono">Erros console/rede</span><strong class="${consolidated.totals.runtimeAndNetworkErrors ? 'critico' : 'ok'}">${consolidated.totals.runtimeAndNetworkErrors}</strong></div>
    </div>
    ${rows || '<p>Nenhum resultado de viewport encontrado em audit-results/data.</p>'}
    <footer>Cânone · Auditoria isolada via Playwright/Chromium (sem alteração de código de interface nem dados de produção).</footer>
  </div>
</body>
</html>`;
}

async function main() {
  const viewports = loadViewportPayloads();
  let totalCaptures = 0;
  let checksPassed = 0;
  let checksTotal = 0;
  let criticalIssues = 0;
  let warnings = 0;
  let runtimeAndNetworkErrors = 0;
  const failures = [];

  for (const vp of viewports) {
    totalCaptures += (vp.captures || []).length;
    checksTotal += (vp.functionalChecks || []).length;
    checksPassed += (vp.functionalChecks || []).filter((c) => c.passed).length;
    criticalIssues += (vp.responsiveIssues || []).filter((i) => i.severity === 'critico').length;
    warnings += (vp.responsiveIssues || []).filter((i) => i.severity === 'aviso').length;
    runtimeAndNetworkErrors += (vp.consoleErrorsCount || 0) + (vp.pageErrorsCount || 0) + (vp.failedRequestsCount || 0);

    for (const c of vp.functionalChecks || []) {
      if (!c.passed) failures.push({ viewport: vp.viewportName, type: 'functional', item: c.name, detail: c.detail });
    }
    for (const i of vp.responsiveIssues || []) {
      if (i.severity === 'critico') {
        failures.push({ viewport: vp.viewportName, type: i.category, item: i.label, detail: i.detail });
      }
    }
  }

  let contactSheetCreated = false;
  try {
    contactSheetCreated = await generateContactSheet(viewports);
  } catch (err) {
    console.warn('Falha ao gerar contact-sheet.png:', err instanceof Error ? err.message : err);
  }

  const consolidated = {
    generatedAt: new Date().toISOString(),
    dataSource: 'real_default (boot limpo sem fixtures)',
    contactSheetCreated,
    totals: {
      viewports: viewports.length,
      captures: totalCaptures,
      checksPassed,
      checksTotal,
      criticalIssues,
      warnings,
      runtimeAndNetworkErrors,
    },
    failures,
    viewports,
  };

  fs.writeFileSync(path.join(REPORT_DIR, 'audit-report.json'), JSON.stringify(consolidated, null, 2), 'utf-8');
  fs.writeFileSync(path.join(REPORT_DIR, 'audit-report.html'), buildHtmlReport(consolidated), 'utf-8');

  const summaryLines = [
    '## Cânone — Resumo da Auditoria Visual Automatizada',
    '',
    `- **Viewports testados**: ${consolidated.totals.viewports}`,
    `- **Capturas PNG geradas**: ${consolidated.totals.captures}`,
    `- **Contact sheet**: ${contactSheetCreated ? 'gerado (`contact-sheet.png`)' : 'não gerado'}`,
    `- **Checks funcionais**: ${checksPassed}/${checksTotal}`,
    `- **Falhas críticas responsivas**: ${criticalIssues}`,
    `- **Avisos responsivos (ex.: touch < 44px / recortes)**: ${warnings}`,
    `- **Erros de console/página/rede**: ${runtimeAndNetworkErrors}`,
    '',
    failures.length === 0
      ? 'Nenhuma falha crítica registrada.'
      : `### Falhas registradas (${failures.length})\n` +
        failures.map((f) => `- \`${f.viewport}\` [${f.type}] **${f.item}** — ${f.detail}`).join('\n'),
    '',
  ];

  const summaryText = summaryLines.join('\n');
  fs.writeFileSync(path.join(LOGS_DIR, 'summary.txt'), summaryText, 'utf-8');
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summaryText}\n`, 'utf-8');
  }

  console.log(summaryText);
}

main().catch((err) => {
  console.error('Erro ao consolidar relatórios de auditoria:', err);
  process.exit(1);
});

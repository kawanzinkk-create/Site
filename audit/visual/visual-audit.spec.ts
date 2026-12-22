import fs from 'fs';
import path from 'path';
import { expect, test, type Page } from '@playwright/test';

const RESULTS_ROOT = path.resolve(process.cwd(), 'audit-results');
const REAL_SCREENSHOT_DIR = path.join(RESULTS_ROOT, 'screenshots', 'real');
const DATA_DIR = path.join(RESULTS_ROOT, 'data');
const LOGS_DIR = path.join(RESULTS_ROOT, 'logs');
const INCLUDE_EXTRA_VIEWS = process.env.INCLUDE_EXTRA_VIEWS === 'true';

const MIN_TOUCH_TARGET = 44;

interface ConsoleLogRecord {
  viewport: string;
  timestamp: string;
  type: string;
  text: string;
  location?: string;
}

interface NetworkLogRecord {
  viewport: string;
  timestamp: string;
  method: string;
  url: string;
  resourceType: string;
  status?: number;
  failure?: string;
  isError: boolean;
}

interface ElementIssue {
  category:
    | 'overflow_horizontal'
    | 'clipped_element'
    | 'touch_target_small'
    | 'overlapping_controls'
    | 'hidden_or_zero_size'
    | 'sticky_chrome_height';
  severity: 'critico' | 'aviso';
  selector: string;
  label: string;
  detail: string;
  rect?: { x: number; y: number; width: number; height: number };
}

interface FunctionalCheck {
  id: string;
  name: string;
  passed: boolean;
  detail: string;
}

interface ViewportAuditPayload {
  viewportName: string;
  dataSource: 'real_default';
  executedAt: string;
  requestedViewport: { width: number; height: number };
  effectiveViewport: { width: number; height: number; devicePixelRatio: number };
  documentSize: { scrollWidth: number; scrollHeight: number; overflowXDelta: number };
  stickyHeaderHeightPx: number;
  stickyHeaderPercent: number;
  captures: Array<{ file: string; label: string; scope: 'real' | 'fixture' }>;
  functionalChecks: FunctionalCheck[];
  responsiveIssues: ElementIssue[];
  consoleErrorsCount: number;
  pageErrorsCount: number;
  failedRequestsCount: number;
  consoleErrors: string[];
  pageErrors: string[];
  failedRequests: NetworkLogRecord[];
}

function ensureDir(dir: string): void {
  fs.mkdirSync(dir, { recursive: true });
}

function sanitizeUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    for (const key of Array.from(parsed.searchParams.keys())) {
      if (/key|token|secret|auth|password|sig/i.test(key)) {
        parsed.searchParams.set(key, '[REDACTED]');
      }
    }
    return parsed.toString();
  } catch {
    return rawUrl.slice(0, 220);
  }
}

function appendJsonLine(filePath: string, payload: unknown): void {
  ensureDir(path.dirname(filePath));
  fs.appendFileSync(filePath, `${JSON.stringify(payload)}\n`, 'utf-8');
}

async function collectDomAudit(page: Page): Promise<{
  effectiveViewport: { width: number; height: number; devicePixelRatio: number };
  documentSize: { scrollWidth: number; scrollHeight: number; overflowXDelta: number };
  stickyHeaderHeightPx: number;
  stickyHeaderPercent: number;
  issues: ElementIssue[];
}> {
  return page.evaluate((minTouch) => {
    const issues: ElementIssue[] = [];
    const innerWidth = window.innerWidth;
    const innerHeight = window.innerHeight;
    const scrollWidth = document.documentElement.scrollWidth;
    const scrollHeight = document.documentElement.scrollHeight;
    const overflowXDelta = Math.max(0, Math.round(scrollWidth - innerWidth));

    const describeEl = (el: Element): { selector: string; label: string } => {
      const tag = el.tagName.toLowerCase();
      const id = el.id ? `#${el.id}` : '';
      const aria = el.getAttribute('aria-label')?.trim() || '';
      const txt = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 48);
      const cls =
        typeof (el as HTMLElement).className === 'string'
          ? (el as HTMLElement).className
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .filter(Boolean)
              .map((c) => `.${c}`)
              .join('')
          : '';
      return {
        selector: `${tag}${id}${cls}`,
        label: aria || txt || tag,
      };
    };

    const isVisible = (el: Element): boolean => {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) {
        return false;
      }
      const rect = el.getBoundingClientRect();
      return rect.width > 0.5 && rect.height > 0.5;
    };

    // 1. Sticky header height audit
    const header = document.querySelector('header');
    let stickyHeaderHeightPx = 0;
    let stickyHeaderPercent = 0;
    if (header) {
      const hRect = header.getBoundingClientRect();
      stickyHeaderHeightPx = Math.round(hRect.height);
      stickyHeaderPercent = Number(((stickyHeaderHeightPx / Math.max(1, innerHeight)) * 100).toFixed(1));
      if (innerWidth < 1024 && stickyHeaderPercent > 15) {
        issues.push({
          category: 'sticky_chrome_height',
          severity: 'aviso',
          selector: 'header',
          label: 'Cabeçalho fixo',
          detail: `Altura do cabeçalho (${stickyHeaderHeightPx}px) excede 15% da viewport (${stickyHeaderPercent}%).`,
          rect: {
            x: Math.round(hRect.x),
            y: Math.round(hRect.y),
            width: Math.round(hRect.width),
            height: Math.round(hRect.height),
          },
        });
      }
    }

    // 2. Document-level horizontal overflow
    if (overflowXDelta > 1) {
      issues.push({
        category: 'overflow_horizontal',
        severity: 'critico',
        selector: 'document.documentElement',
        label: 'Documento',
        detail: `scrollWidth (${scrollWidth}px) excede innerWidth (${innerWidth}px) em +${overflowXDelta}px.`,
      });
    }

    // 3. Elements overflowing viewport horizontally or clipped text
    const candidates = Array.from(
      document.querySelectorAll('header *, main section, main h1, main h2, main h3, main button, main a, footer *')
    );
    const seenOverflow = new Set<string>();

    for (const el of candidates) {
      if (!isVisible(el)) continue;
      const rect = el.getBoundingClientRect();
      const style = window.getComputedStyle(el);

      if (rect.right > innerWidth + 2 || rect.left < -2) {
        const { selector, label } = describeEl(el);
        const key = `${selector}|${label}`;
        if (!seenOverflow.has(key)) {
          seenOverflow.add(key);
          issues.push({
            category: 'overflow_horizontal',
            severity: 'critico',
            selector,
            label,
            detail: `Elemento ultrapassa largura da viewport (left=${Math.round(rect.left)}px, right=${Math.round(rect.right)}px, viewport=${innerWidth}px).`,
            rect: {
              x: Math.round(rect.x),
              y: Math.round(rect.y),
              width: Math.round(rect.width),
              height: Math.round(rect.height),
            },
          });
        }
      }

      if (
        (style.overflowX === 'hidden' || style.overflowX === 'clip') &&
        el.scrollWidth > el.clientWidth + 4 &&
        style.textOverflow !== 'ellipsis' &&
        !el.classList.contains('line-clamp-2') &&
        !el.classList.contains('line-clamp-3')
      ) {
        const { selector, label } = describeEl(el);
        issues.push({
          category: 'clipped_element',
          severity: 'aviso',
          selector,
          label,
          detail: `Conteúdo horizontalmente cortado (scrollWidth=${el.scrollWidth}px > clientWidth=${el.clientWidth}px).`,
          rect: {
            x: Math.round(rect.x),
            y: Math.round(rect.y),
            width: Math.round(rect.width),
            height: Math.round(rect.height),
          },
        });
      }
    }

    // 4. Touch targets (< 44px on mobile/tablet) & zero-size interactive checks
    const interactives = Array.from(document.querySelectorAll('button, a[href], [role="button"]'));
    const visibleInteractives: Array<{ el: Element; rect: DOMRect; info: { selector: string; label: string } }> = [];

    for (const el of interactives) {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      const rect = el.getBoundingClientRect();
      const info = describeEl(el);

      if (rect.width === 0 || rect.height === 0) {
        if (!el.hasAttribute('aria-hidden') && style.opacity !== '0') {
          issues.push({
            category: 'hidden_or_zero_size',
            severity: 'aviso',
            selector: info.selector,
            label: info.label,
            detail: `Elemento interativo sem área visível (${Math.round(rect.width)}x${Math.round(rect.height)}px).`,
          });
        }
        continue;
      }

      visibleInteractives.push({ el, rect, info });

      if (innerWidth <= 768) {
        if (rect.width < minTouch - 0.5 || rect.height < minTouch - 0.5) {
          issues.push({
            category: 'touch_target_small',
            severity: 'aviso',
            selector: info.selector,
            label: info.label,
            detail: `Área de toque inferior ao mínimo ${minTouch}px (${Math.round(rect.width)}×${Math.round(rect.height)}px).`,
            rect: {
              x: Math.round(rect.x),
              y: Math.round(rect.y),
              width: Math.round(rect.width),
              height: Math.round(rect.height),
            },
          });
        }
      }
    }

    // 5. Overlapping sibling/visible interactive controls check
    for (let i = 0; i < visibleInteractives.length; i += 1) {
      for (let j = i + 1; j < visibleInteractives.length; j += 1) {
        const a = visibleInteractives[i];
        const b = visibleInteractives[j];
        if (a.el.contains(b.el) || b.el.contains(a.el)) continue;

        const overlapW = Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left);
        const overlapH = Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top);
        if (overlapW > 3 && overlapH > 3) {
          issues.push({
            category: 'overlapping_controls',
            severity: 'critico',
            selector: `${a.info.selector} ∩ ${b.info.selector}`,
            label: `${a.info.label} × ${b.info.label}`,
            detail: `Sobreposição detectada (${Math.round(overlapW)}×${Math.round(overlapH)}px).`,
          });
        }
      }
    }

    return {
      effectiveViewport: {
        width: innerWidth,
        height: innerHeight,
        devicePixelRatio: window.devicePixelRatio || 1,
      },
      documentSize: {
        scrollWidth,
        scrollHeight,
        overflowXDelta,
      },
      stickyHeaderHeightPx,
      stickyHeaderPercent,
      issues,
    };
  }, MIN_TOUCH_TARGET);
}

test('auditoria visual e funcional da página inicial', async ({ page }, testInfo) => {
  const viewportName = testInfo.project.name;
  const requested = testInfo.project.use.viewport || { width: 1280, height: 720 };
  const vpDir = path.join(REAL_SCREENSHOT_DIR, viewportName);
  ensureDir(vpDir);
  ensureDir(DATA_DIR);
  ensureDir(LOGS_DIR);

  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: NetworkLogRecord[] = [];
  const captures: ViewportAuditPayload['captures'] = [];
  const functionalChecks: FunctionalCheck[] = [];

  const capture = async (fileName: string, label: string, options?: { fullPage?: boolean }) => {
    const rel = path.join('screenshots', 'real', viewportName, fileName);
    await page.screenshot({
      path: path.join(RESULTS_ROOT, rel),
      fullPage: Boolean(options?.fullPage),
      animations: 'disabled',
    });
    captures.push({ file: rel.replace(/\\/g, '/'), label, scope: 'real' });
  };

  page.on('console', (msg) => {
    const entry: ConsoleLogRecord = {
      viewport: viewportName,
      timestamp: new Date().toISOString(),
      type: msg.type(),
      text: msg.text(),
      location: msg.location()?.url ? sanitizeUrl(msg.location().url) : undefined,
    };
    appendJsonLine(path.join(LOGS_DIR, 'browser-console.jsonl'), entry);
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  page.on('pageerror', (err) => {
    const msg = `${err.name}: ${err.message}`;
    pageErrors.push(msg);
    appendJsonLine(path.join(LOGS_DIR, 'browser-console.jsonl'), {
      viewport: viewportName,
      timestamp: new Date().toISOString(),
      type: 'pageerror',
      text: msg,
    });
  });

  page.on('response', (res) => {
    const status = res.status();
    const record: NetworkLogRecord = {
      viewport: viewportName,
      timestamp: new Date().toISOString(),
      method: res.request().method(),
      url: sanitizeUrl(res.url()),
      resourceType: res.request().resourceType(),
      status,
      isError: status >= 400,
    };
    appendJsonLine(path.join(LOGS_DIR, 'network.jsonl'), record);
    if (record.isError) failedRequests.push(record);
  });

  page.on('requestfailed', (req) => {
    const record: NetworkLogRecord = {
      viewport: viewportName,
      timestamp: new Date().toISOString(),
      method: req.method(),
      url: sanitizeUrl(req.url()),
      resourceType: req.resourceType(),
      failure: req.failure()?.errorText || 'request_failed',
      isError: true,
    };
    appendJsonLine(path.join(LOGS_DIR, 'network.jsonl'), record);
    failedRequests.push(record);
  });

  // 1. Clean initial load (real default state — no injected fixtures)
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(300);

  const heroHeading = page.getByRole('heading', { name: /Painel central de comando narrativo/i });
  const initialLoaded = await heroHeading.isVisible().catch(() => false);
  functionalChecks.push({
    id: 'initial_load',
    name: 'Carregamento inicial da página Início',
    passed: initialLoaded,
    detail: initialLoaded
      ? 'Título institucional e estrutura principal renderizados.'
      : 'Título principal da página inicial não encontrado.',
  });

  // Capture above-the-fold & full page
  await capture('home-fold.png', `${requested.width}px · Primeira dobra`);
  await capture('home-full.png', `${requested.width}px · Página inteira`, { fullPage: true });

  // Scroll through every section and capture each section
  const sections: Array<{ selector: string; file: string; label: string }> = [
    { selector: 'main section >> nth=0', file: 'section-intro.png', label: 'Apresentação do ecossistema' },
    { selector: '[aria-labelledby="visao-operacional-heading"]', file: 'section-operacional.png', label: 'Visão geral operacional' },
    { selector: '[aria-labelledby="continuidade-heading"]', file: 'section-continuidade.png', label: 'Continuidade de trabalho' },
    { selector: '[aria-labelledby="acesso-rapido-heading"]', file: 'section-acesso-rapido.png', label: 'Acesso rápido' },
    { selector: '#atividade-recente', file: 'section-atividade.png', label: 'Atividade recente (estado vazio real)' },
  ];

  for (const sec of sections) {
    const loc = page.locator(sec.selector).first();
    if (await loc.isVisible().catch(() => false)) {
      await loc.scrollIntoViewIfNeeded();
      await page.waitForTimeout(180);
      await loc.screenshot({
        path: path.join(vpDir, sec.file),
        animations: 'disabled',
      });
      captures.push({
        file: `screenshots/real/${viewportName}/${sec.file}`,
        label: `${requested.width}px · ${sec.label}`,
        scope: 'real',
      });
    }
  }

  // Verify real honest empty state for recent activities on clean boot
  const emptyActivityVisible = await page
    .getByText(/Nenhuma atividade registrada ainda/i)
    .isVisible()
    .catch(() => false);
  functionalChecks.push({
    id: 'empty_activity_state',
    name: 'Estado vazio honesto em Atividade recente',
    passed: emptyActivityVisible,
    detail: emptyActivityVisible
      ? 'Exibido corretamente sem inventar histórico.'
      : 'Texto de estado vazio de atividades não encontrado.',
  });

  // Full scroll check back to top
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(150);
  const reachedBottom = await page.evaluate(
    () => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(150);
  functionalChecks.push({
    id: 'full_scroll',
    name: 'Rolagem completa da página',
    passed: reachedBottom,
    detail: reachedBottom
      ? 'Rolagem alcançou o rodapé integralmente.'
      : 'Não foi possível rolar até o final do documento.',
  });

  // Responsive DOM audit on top-of-page clean state
  const domAudit = await collectDomAudit(page);

  // Mobile/tablet drawer menu open & close check (< 1024px)
  if (requested.width < 1024) {
    const menuBtn = page.getByRole('button', { name: /Abrir menu de navegação/i });
    const menuVisible = await menuBtn.isVisible().catch(() => false);
    if (menuVisible) {
      await menuBtn.click();
      const drawer = page.getByRole('dialog', { name: /Menu principal/i });
      const opened = await drawer.isVisible().catch(() => false);
      if (opened) {
        await capture('mobile-menu-open.png', `${requested.width}px · Menu lateral aberto`);
        await page.keyboard.press('Escape');
        await page.waitForTimeout(180);
      }
      const closed = !(await drawer.isVisible().catch(() => false));
      functionalChecks.push({
        id: 'mobile_menu',
        name: 'Abertura e fechamento do menu móvel',
        passed: opened && closed,
        detail: `abriu=${opened}, fechou_com_ESC=${closed}`,
      });
    } else {
      functionalChecks.push({
        id: 'mobile_menu',
        name: 'Abertura e fechamento do menu móvel',
        passed: false,
        detail: 'Botão de menu móvel não ficou visível abaixo de 1024px.',
      });
    }
  }

  // Settings drawer open & close check (all viewports)
  const settingsBtn = page.getByRole('button', { name: /Abrir configurações do ambiente/i });
  await settingsBtn.click();
  const settingsDialog = page.getByRole('dialog', { name: /Configurações do ambiente/i });
  const settingsOpened = await settingsDialog.isVisible().catch(() => false);
  let settingsHasRealSections = false;
  if (settingsOpened) {
    await page.waitForTimeout(150);
    await capture('settings-open.png', `${requested.width}px · Configurações abertas`);
    settingsHasRealSections =
      (await settingsDialog.getByText(/Conta e autenticação/i).isVisible().catch(() => false)) &&
      (await settingsDialog.getByText(/Sincronização/i).isVisible().catch(() => false)) &&
      (await settingsDialog.getByText(/Governança e travas/i).isVisible().catch(() => false)) &&
      (await settingsDialog.getByText(/Backup e portabilidade/i).isVisible().catch(() => false));
    await settingsDialog.getByRole('button', { name: /Fechar painel/i }).click();
    await page.waitForTimeout(150);
  }
  const settingsClosed = !(await settingsDialog.isVisible().catch(() => false));
  functionalChecks.push({
    id: 'settings_drawer',
    name: 'Abertura, conteúdo real e fechamento das configurações',
    passed: settingsOpened && settingsHasRealSections && settingsClosed,
    detail: `abriu=${settingsOpened}, secoes_reais=${settingsHasRealSections}, fechou=${settingsClosed}`,
  });

  // Functional navigation & primary CTA checks (verifying outcome, not just click)
  // 1. Ver projetos
  await page.getByRole('button', { name: /^Ver projetos$/i }).click();
  const projectsOk = await page
    .getByRole('heading', { name: /Biblioteca de Franquias/i })
    .isVisible()
    .catch(() => false);
  functionalChecks.push({
    id: 'nav_projetos',
    name: 'Botão "Ver projetos" abre biblioteca',
    passed: projectsOk,
    detail: projectsOk ? 'Título "Biblioteca de Franquias" exibido.' : 'Tela de Projetos não carregou.',
  });
  if (INCLUDE_EXTRA_VIEWS && projectsOk) {
    await capture('extra-projetos.png', `${requested.width}px · Projetos (extra)`, { fullPage: true });
  }

  // Return to Início via brand wordmark
  await page.getByRole('button', { name: /Cânone/i }).first().click();
  const returnedHome = await heroHeading.isVisible().catch(() => false);
  functionalChecks.push({
    id: 'nav_home_wordmark',
    name: 'Logo "Cânone" retorna para Início',
    passed: returnedHome,
    detail: returnedHome ? 'Página inicial reaberta com sucesso.' : 'Retorno à inicial falhou.',
  });

  // 2. Primary CTA "Retomar A Última Tela" opens Studio
  await page.getByRole('button', { name: /Retomar A Última Tela/i }).click();
  const studioOk = await page
    .getByRole('button', { name: /Visão & Pontos Cegos/i })
    .isVisible()
    .catch(() => false);
  functionalChecks.push({
    id: 'cta_retomar_estudio',
    name: 'Botão "Retomar A Última Tela" abre o Estúdio',
    passed: studioOk,
    detail: studioOk ? 'Estúdio da franquia A Última Tela aberto.' : 'Estúdio não abriu após clique.',
  });
  if (INCLUDE_EXTRA_VIEWS && studioOk) {
    await capture('extra-estudio.png', `${requested.width}px · Estúdio (extra)`, { fullPage: true });
  }

  // Return to Início & test Quick Shortcut "Biblioteca de prompts"
  await page.getByRole('button', { name: /Cânone/i }).first().click();
  await page.getByRole('button', { name: /Biblioteca de prompts/i }).click();
  const promptsOk = await page
    .getByRole('heading', { name: /Biblioteca de Prompts|Prompts Mestres/i })
    .first()
    .isVisible()
    .catch(() => false);
  functionalChecks.push({
    id: 'shortcut_prompts',
    name: 'Atalho "Biblioteca de prompts" abre tela de prompts',
    passed: promptsOk,
    detail: promptsOk ? 'Tela de Prompts carregada.' : 'Tela de Prompts não identificada.',
  });

  // Return to Início & test Quick Shortcut "Método"
  await page.getByRole('button', { name: /Cânone/i }).first().click();
  await page.getByRole('button', { name: /Método.*Arquitetura editorial/i }).click();
  const methodOk = await page
    .getByText(/7 Camadas|Sete Camadas/i)
    .first()
    .isVisible()
    .catch(() => false);
  functionalChecks.push({
    id: 'shortcut_metodo',
    name: 'Atalho "Método" abre guia das 7 camadas',
    passed: methodOk,
    detail: methodOk ? 'Guia das 7 camadas exibido.' : 'Conteúdo do Método não encontrado.',
  });

  // Persist viewport telemetry JSON BEFORE assertions so reports always exist
  const payload: ViewportAuditPayload = {
    viewportName,
    dataSource: 'real_default',
    executedAt: new Date().toISOString(),
    requestedViewport: requested,
    effectiveViewport: domAudit.effectiveViewport,
    documentSize: domAudit.documentSize,
    stickyHeaderHeightPx: domAudit.stickyHeaderHeightPx,
    stickyHeaderPercent: domAudit.stickyHeaderPercent,
    captures,
    functionalChecks,
    responsiveIssues: domAudit.issues,
    consoleErrorsCount: consoleErrors.length,
    pageErrorsCount: pageErrors.length,
    failedRequestsCount: failedRequests.length,
    consoleErrors,
    pageErrors,
    failedRequests,
  };

  fs.writeFileSync(path.join(DATA_DIR, `${viewportName}.json`), JSON.stringify(payload, null, 2), 'utf-8');

  // Record hard failures honestly without aborting earlier evidence capture
  const failedChecks = functionalChecks.filter((c) => !c.passed);
  const criticalOverflow = domAudit.issues.filter((i) => i.category === 'overflow_horizontal');

  expect.soft(pageErrors, 'Erros JavaScript não tratados (pageerror)').toEqual([]);
  expect.soft(
    failedChecks.map((c) => `${c.name}: ${c.detail}`),
    'Verificações funcionais falharam'
  ).toEqual([]);
  expect.soft(
    criticalOverflow.map((i) => `${i.label}: ${i.detail}`),
    'Overflow horizontal detectado'
  ).toEqual([]);
});

import { defineConfig } from '@playwright/test';

const BASE_URL = process.env.AUDIT_BASE_URL || 'http://127.0.0.1:4173';
const IS_LOCAL_TARGET =
  BASE_URL.startsWith('http://127.0.0.1') || BASE_URL.startsWith('http://localhost');

// Block accidental execution against production unless explicitly authorized
if (!IS_LOCAL_TARGET && process.env.ALLOW_EXTERNAL_AUDIT !== 'true') {
  throw new Error(
    `Execução bloqueada por segurança: AUDIT_BASE_URL="${BASE_URL}" aponta para host externo. ` +
      'Defina ALLOW_EXTERNAL_AUDIT=true somente com autorização expressa.'
  );
}

export const VIEWPORT_MATRIX = [
  { name: 'mobile-360', label: '360px (Android compacto)', width: 360, height: 800, isMobile: true },
  { name: 'mobile-375', label: '375px (Mobile padrão)', width: 375, height: 812, isMobile: true },
  { name: 'mobile-390', label: '390px (Mobile moderno)', width: 390, height: 844, isMobile: true },
  { name: 'tablet-768', label: '768px (Tablet retrato)', width: 768, height: 1024, isMobile: true },
  { name: 'desktop-1280', label: '1280px (Desktop HD)', width: 1280, height: 720, isMobile: false },
  { name: 'desktop-1440', label: '1440px (Desktop amplo)', width: 1440, height: 900, isMobile: false },
] as const;

export default defineConfig({
  testDir: '.',
  testMatch: /visual-audit\.spec\.ts/,
  outputDir: '../../audit-results/playwright-temp',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 90_000,
  expect: {
    timeout: 15_000,
  },
  reporter: [
    ['list'],
    ['json', { outputFile: '../../audit-results/logs/test-results.json' }],
    ['html', { outputFolder: '../../audit-results/report/playwright-html', open: 'never' }],
  ],
  use: {
    baseURL: BASE_URL,
    browserName: 'chromium',
    headless: true,
    ignoreHTTPSErrors: false,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    colorScheme: 'dark',
    reducedMotion: 'reduce',
    // Block external credentialed requests; allow Google Fonts only if reachable
    extraHTTPHeaders: {},
  },
  projects: VIEWPORT_MATRIX.map((vp) => ({
    name: vp.name,
    use: {
      viewport: { width: vp.width, height: vp.height },
      hasTouch: vp.isMobile,
      isMobile: vp.width < 768,
      deviceScaleFactor: 1,
    },
  })),
  webServer: IS_LOCAL_TARGET
    ? {
        command: 'npx vite preview --host 127.0.0.1 --port 4173 --strictPort',
        url: 'http://127.0.0.1:4173',
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
        stdout: 'pipe',
        stderr: 'pipe',
      }
    : undefined,
});

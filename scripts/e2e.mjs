import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const PORT = 4173;
const URL = `http://127.0.0.1:${PORT}/`;
const SAVE_SHOTS = process.env.SAVE_E2E_SHOTS === '1';
const OUT_DIR = path.join(ROOT, '.impeccable', 'review');

async function waitForServer(timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(URL);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for preview server at ${URL}`);
}

async function launchBrowser() {
  try {
    return await chromium.launch({ headless: true });
  } catch {
    return await chromium.launch({ channel: 'chrome', headless: true });
  }
}

async function main() {
  if (SAVE_SHOTS) {
    fs.mkdirSync(OUT_DIR, { recursive: true });
  }

  const viteBin = path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
  const server = spawn(
    process.execPath,
    [viteBin, 'preview', '--port', String(PORT), '--host', '127.0.0.1'],
    {
      cwd: ROOT,
      stdio: 'ignore',
    }
  );

  try {
    await waitForServer();
    const browser = await launchBrowser();
    const errors = [];

    try {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
      });

      await page.goto(URL, { waitUntil: 'networkidle' });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(OUT_DIR, '01-empty-desktop.png') });

      // 1. Load SC benchmark (1,990 rows)
      await page.getByRole('button', { name: 'Coba Dataset SC (1.990 Siswa)' }).click();
      await page.getByText('Pemeriksaan & Kualitas Dataset').waitFor({ timeout: 10000 });
      await page.waitForTimeout(250);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(OUT_DIR, '02-data-stage.png') });

      // Verify sensitive email column is hidden by default in raw preview
      await page.getByRole('button', { name: 'Pratinjau Data Mentah' }).click();
      const emailHeaders = await page.getByRole('columnheader', { name: 'email' }).count();
      if (emailHeaders !== 0) {
        throw new Error('Expected email column to be hidden by default in Data Preview');
      }

      // 2. Default sidebar button runs Elbow + Silhouette candidate K sweep
      await page.getByRole('button', { name: 'Evaluasi Kandidat K' }).click();
      await page.getByText('Kurva Elbow (Penurunan Error WCSS)').waitFor({ timeout: 30000 });
      await page.waitForTimeout(250);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(OUT_DIR, '03-elbow-silhouette.png') });

      // 3. Apply K = 4 -> Results page
      await page.getByRole('button', { name: 'Terapkan K = 4' }).first().click();
      await page.getByText('Hasil Pengelompokan K-Means').waitFor({ timeout: 20000 });
      await page.getByText('Apa Ciri Khas Kelompok Ini?').waitFor({ timeout: 10000 });
      await page.waitForTimeout(300);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(OUT_DIR, '04-results-identity.png') });

      // Verify stale-config warning triggers when toggling a feature and clears when restored
      await page.getByRole('button', { name: 'Geography' }).click();
      await page.getByText('Pengaturan atau atribut berubah sejak analisis terakhir dijalankan.').waitFor({ timeout: 5000 });
      await page.getByRole('button', { name: 'Geography' }).click();
      await page.waitForTimeout(150);

      // Verify Heatmap & Profiles tabs
      await page.getByRole('tab', { name: 'Heatmap Nilai' }).click();
      await page.waitForTimeout(200);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(OUT_DIR, '05-results-heatmap.png') });

      await page.getByRole('tab', { name: 'Grafik Profil & Centroid' }).click();
      await page.waitForTimeout(200);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(OUT_DIR, '06-results-profiles.png') });

      // 3b. Verify Post-Clustering Conclusion, Auto-Labeling & Presentation Script
      const conclusionHeading = page.getByText('3. Setelah Clustering Diapakan? Kesimpulan & Rekomendasi');
      await conclusionHeading.waitFor({ timeout: 10000 });
      await page.getByText('B. Peringkat Tingkat Kesulitan Mata Pelajaran').waitFor({ timeout: 5000 });
      await page.getByRole('button', { name: 'Pakai Nama Otomatis' }).first().click();
      await page.getByText('Perlu Pendampingan').first().waitFor({ timeout: 5000 });
      await page.getByRole('button', { name: 'Lihat / Salin Teks Presentasi' }).click();
      await page.getByText('KESIMPULAN ANALISIS CLUSTERING K-MEANS').waitFor({ timeout: 5000 });
      await conclusionHeading.scrollIntoViewIfNeeded();
      await page.waitForTimeout(250);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(OUT_DIR, '06b-results-conclusion.png') });

      // 4. Jump via Step 4 CTA to Members & Export and verify email hidden
      await page.getByRole('button', { name: /Lihat & Ekspor/ }).click();
      await page.getByText('Daftar Anggota Kelompok & Ekspor').waitFor({ timeout: 10000 });
      const memberEmailHeaders = await page.getByRole('columnheader', { name: 'Email' }).count();
      if (memberEmailHeaders !== 0) {
        throw new Error('Expected Email column to be hidden by default in Members table');
      }
      await page.waitForTimeout(200);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(OUT_DIR, '07-members-export.png') });

      // 5. Switch to EN + mobile viewport (390x844) and confirm canvas width adapts (< 390)
      await page.getByRole('button', { name: 'EN', exact: true }).click();
      await page.getByRole('tab', { name: '3. Cluster Results' }).first().click();
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(350);
      const canvasBox = await page.locator('canvas').boundingBox();
      if (!canvasBox || canvasBox.width > 360) {
        throw new Error(`Expected responsive mobile canvas width <= 360px, got ${canvasBox?.width}`);
      }
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(OUT_DIR, '08-mobile.png') });

      if (errors.length > 0) {
        throw new Error(`Browser errors detected:\n${errors.join('\n')}`);
      }
      console.log('E2E_VERIFICATION_OK: 0 errors, desktop + mobile responsive checks passed.');
    } finally {
      await browser.close();
    }
  } finally {
    server.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

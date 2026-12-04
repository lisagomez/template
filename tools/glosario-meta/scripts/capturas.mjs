#!/usr/bin/env node
/**
 * Capturas del Estudio sobre la capa de Meta (evidencia del goal, no prueba): el lienzo del laboratorio con
 * `ESTUDIO_CAPA=meta`, la procedencia de una métrica de Meta (definición citada y su URL) y el desglose por campaña.
 *
 *   ESTUDIO_LABORATORIO=1 ESTUDIO_CAPA=meta npm run dev      (en otra terminal; anota el puerto)
 *   node tools/glosario-meta/scripts/capturas.mjs http://localhost:3001
 * → docs/goals/glosario-meta-capturas/*.png
 */
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const RAIZ = join(import.meta.dirname, '..', '..', '..')
const { chromium } = createRequire(join(RAIZ, 'package.json'))('playwright')
const base = process.argv[2] ?? 'http://localhost:3000'
const salida = join(RAIZ, 'docs', 'goals', 'glosario-meta-capturas')
mkdirSync(salida, { recursive: true })

const navegador = await chromium.launch()
try {
  const p = await navegador.newPage({ viewport: { width: 1440, height: 1000 }, locale: 'es-MX' })
  await p.goto(`${base}/laboratorio-estudio-dashboards`, { waitUntil: 'networkidle', timeout: 120_000 })
  await p.getByText('Anuncios de Meta, datos sintéticos').first().waitFor({ timeout: 120_000 })
  await p.locator('[data-componente="cpm-campana"]').waitFor({ timeout: 60_000 })
  // La guía de primer arranque de la capa de la app tapa el lienzo: se recorre como lo haría una persona.
  for (let k = 0; k < 8 && (await p.locator('.capa-velo').count()) > 0; k++) {
    const botones = p.locator('.capa-velo button')
    if (!(await botones.count())) break
    await botones.last().click()
    await p.waitForTimeout(600)
  }
  await p.waitForTimeout(1500)
  await p.screenshot({ path: join(salida, '1-tablero-meta.png'), fullPage: true })
  console.log('▸ 1-tablero-meta.png: el lienzo sobre la capa de Meta')

  await p.locator('[data-componente="kpis"]').getByRole('button', { name: 'Procedencia' }).click()
  await p.getByText('developers.facebook.com').first().waitFor({ timeout: 30_000 })
  await p.waitForTimeout(800)
  await p.screenshot({ path: join(salida, '2-procedencia-cpm-roas.png'), fullPage: true })
  const panel = p.locator('aside').first()
  if (await panel.count()) await panel.screenshot({ path: join(salida, '3-panel-definicion-y-fuente.png') })
  const texto = await p.locator('body').innerText()
  for (const clave of ['Costo por mil impresiones (CPM)', 'ROAS de compras', 'developers.facebook.com', 'business/help', 'razon-de-sumas']) console.log(`   ${texto.includes(clave) ? '✓' : '✗'} el panel muestra «${clave}»`)

  await p.locator('[data-componente="cpm-campana"]').screenshot({ path: join(salida, '4-desglose-cpm-por-campana.png') })
  await p.locator('[data-componente="roas-campana"]').screenshot({ path: join(salida, '5-desglose-roas-por-campana.png') })
  console.log('▸ 4-desglose-cpm-por-campana.png y 5-desglose-roas-por-campana.png')
} finally {
  await navegador.close()
}

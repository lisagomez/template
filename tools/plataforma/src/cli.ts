#!/usr/bin/env node
/**
 * `t25`: el CLI de la plataforma. En seco por defecto: lo que escribe fuera de `dist/` pide `--aplicar`.
 * Subcomandos: genera-contratos [--aplicar] · ayuda <producto>
 */
import { aAyuda } from './contrato/generadores.js'
import { CONTRATOS } from './contratos/index.js'
import { generaContratos } from './contratos/genera.js'

function main(argv: string[]): number {
  const [sub, ...resto] = argv
  if (sub === 'genera-contratos') {
    const aplicar = resto.includes('--aplicar')
    const r = generaContratos(aplicar ? 'escribe' : 'comprueba')
    for (const x of r) console.log(`${x.igual ? '✓ igual' : aplicar ? '✎ escrito' : '✗ difiere'}  ${x.ruta}`)
    return r.every((x) => x.igual) || aplicar ? 0 : 1
  }
  if (sub === 'ayuda') {
    const c = CONTRATOS[resto[0] ?? '']
    if (!c) { console.error(`productos: ${Object.keys(CONTRATOS).join(', ')}`); return 2 }
    console.log(aAyuda(c))
    return 0
  }
  console.log('t25 genera-contratos [--aplicar] · ayuda <producto>')
  return sub ? 2 : 0
}

process.exitCode = main(process.argv.slice(2))

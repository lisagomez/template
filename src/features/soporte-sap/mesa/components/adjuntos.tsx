'use client'

/**
 * Adjuntar un archivo al caso (revisión 15 de la AISIA): CSV, Excel (.xlsx) o PDF. Se lee AQUÍ, en el navegador del
 * experto, y el archivo no se sube: de él solo sale lo técnico (transacciones, mensajes y objetos) y cuántas
 * filas, columnas o páginas tiene. Antes de correr el caso, el experto ve exactamente eso, y puede quitarlo.
 *
 * El nombre del archivo solo se pinta aquí: no viaja (puede llevar el de una persona).
 */
import { useId, useRef } from 'react'
import { ADJUNTOS_MAXIMOS, piezasDe, tamanoDe, type Adjunto } from '../services/adjunto'
import { leeAdjunto } from '../services/lee-adjunto'
import { Chip } from './ui'

export type AdjuntoLocal = { readonly id: string; readonly nombre: string; readonly adjunto?: Adjunto; readonly error?: string; readonly leyendo?: boolean }
const ACEPTA = '.csv,.xlsx,.xls,.pdf,text/csv,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel'
const TIPO: Readonly<Record<Adjunto['tipo'], string>> = { csv: 'CSV', xlsx: 'Excel', pdf: 'PDF' }

export function Adjuntos({ lista, cambia, catalogo, usa }: {
  lista: readonly AdjuntoLocal[]
  cambia: (f: (l: readonly AdjuntoLocal[]) => readonly AdjuntoLocal[]) => void
  catalogo: ReadonlySet<string>
  /** Llevar una transacción o un mensaje del adjunto a su campo del caso. */
  usa: (campo: 'transaccion' | 'mensaje', valor: string) => void
}) {
  const entrada = useRef<HTMLInputElement>(null)
  const base = useId()
  const lleno = lista.length >= ADJUNTOS_MAXIMOS

  const agrega = (archivos: FileList | null) => {
    const nuevos = [...(archivos ?? [])].slice(0, ADJUNTOS_MAXIMOS - lista.length)
    nuevos.forEach((f, k) => {
      const id = `${base}-${Date.now()}-${k}`
      cambia((l) => [...l, { id, nombre: f.name, leyendo: true }])
      void f.arrayBuffer()
        .then((b) => leeAdjunto(f.name, new Uint8Array(b), catalogo))
        .then((r) => cambia((l) => l.map((x) => (x.id === id ? ('adjunto' in r ? { id, nombre: f.name, adjunto: r.adjunto } : { id, nombre: f.name, error: r.error }) : x))))
    })
    if (entrada.current) entrada.current.value = ''
  }

  return (
    <div className="mt-2 space-y-2" data-prueba="adjuntos">
      <input ref={entrada} id={`${base}-archivo`} type="file" accept={ACEPTA} multiple className="sr-only" onChange={(e) => agrega(e.target.files)} data-prueba="adjunta-archivo" disabled={lleno} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => entrada.current?.click()} disabled={lleno} data-prueba="adjuntar"
          className="inline-flex items-center gap-2 rounded-full border border-violet-300 bg-white px-3 py-1.5 text-sm font-semibold text-violet-800 hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-50">
          <span aria-hidden>📎</span> Adjuntar archivo
        </button>
        <span className="text-xs text-neutral-500">CSV, Excel (.xlsx) o PDF, hasta {ADJUNTOS_MAXIMOS}. Se lee aquí, en tu navegador: el archivo no se sube y solo se manda lo técnico.</span>
      </div>
      {lista.map((x) => <Leido key={x.id} x={x} quita={() => cambia((l) => l.filter((y) => y.id !== x.id))} usa={usa} />)}
    </div>
  )
}

function Leido({ x, quita, usa }: { x: AdjuntoLocal; quita: () => void; usa: (campo: 'transaccion' | 'mensaje', valor: string) => void }) {
  const a = x.adjunto
  const piezas = a ? piezasDe(a) : []
  return (
    <div className={`rounded-2xl border p-3 text-sm ${x.error ? 'border-rose-200 bg-rose-50' : 'border-violet-200 bg-violet-50/40'}`} data-prueba="adjunto-leido">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-neutral-900">
          {x.nombre} <span className="font-normal text-neutral-500">{x.leyendo ? '· leyendo…' : a ? `· ${TIPO[a.tipo]} · ${tamanoDe(a)}` : ''}</span>
        </span>
        <button type="button" onClick={quita} className="text-xs font-semibold text-neutral-600 underline" data-prueba="quita-adjunto">Quitar</button>
      </div>
      {x.error ? <p className="mt-1 text-xs font-semibold text-rose-800" data-prueba="adjunto-error">No se pudo leer: {x.error}.</p> : null}
      {a ? (
        <div className="mt-2" data-prueba="lo-que-se-manda">
          <p className="text-xs text-neutral-600">{piezas.length ? 'Esto es lo único que se manda al agente:' : 'No encontré nada técnico (transacciones, mensajes u objetos Z): solo se manda su tamaño.'}</p>
          <div className="mt-1 flex flex-wrap gap-1">
            {a.transacciones.map((t) => <button key={`t-${t}`} type="button" onClick={() => usa('transaccion', t)} title="Usarla como la transacción del caso"><Chip className="bg-white font-mono text-violet-900 ring-1 ring-violet-200 hover:bg-violet-100">{t}</Chip></button>)}
            {a.mensajes.map((m) => <button key={`m-${m}`} type="button" onClick={() => usa('mensaje', m)} title="Usarlo como el mensaje del caso"><Chip className="bg-white font-mono text-rose-900 ring-1 ring-rose-200 hover:bg-rose-50">{m}</Chip></button>)}
            {a.objetos.map((o) => <Chip key={`o-${o}`} className="bg-white font-mono text-neutral-800 ring-1 ring-neutral-200">{o}</Chip>)}
          </div>
          {a.transacciones.length || a.mensajes.length ? <p className="mt-1 text-xs text-neutral-500">Toca una transacción o un mensaje para llevarlo a su campo.</p> : null}
        </div>
      ) : null}
    </div>
  )
}

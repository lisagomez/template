'use client';

/**
 * La sección libre en el panel: filas de una a tres columnas y, en cada columna, sus elementos. Todo estilo es un valor
 * de su lista (tamaño, tono, alto o figura); los textos se escriben con el mismo filtro que el resto y la promesa se
 * elige de la lista. El botón es la acción principal del negocio: aquí no se le cambia texto ni destino.
 */
import type { AccionLibre, Bloque, ElementoLibre, VistaBloque, VistaEditor } from '../../services/editor';
import { FIGURAS } from '../../services/rotulos';
import { useEditor } from '../../store/editor';
import { Campo } from './campos';
import { FotoEnSeccion } from './foto';

type Libre = Extract<Bloque, { tipo: 'libre' }>;
type Manda = (a: AccionLibre) => void;

const NOMBRES: Readonly<Record<ElementoLibre['tipo'], string>> = {
  titular: 'Titular', texto: 'Texto', lista: 'Lista', promesa: 'Promesa de la lista', figura: 'Imagen', boton: 'Botón principal', espacio: 'Espacio',
  imagen: 'Foto del negocio',
};
/** Lo que se agrega vacío desde la lista; la foto se pone con su propio control, porque nace con una foto. */
const AGREGABLES = (Object.keys(NOMBRES) as ElementoLibre['tipo'][]).filter((t): t is Exclude<ElementoLibre['tipo'], 'imagen'> => t !== 'imagen');
const ESTILOS: Readonly<Partial<Record<ElementoLibre['tipo'], Readonly<Record<string, readonly string[]>>>>> = {
  titular: { tamano: ['m', 'l', 'xl'] }, texto: { tamano: ['s', 'm', 'l'], tono: ['texto', 'suave'] }, espacio: { alto: ['s', 'm', 'l'] },
};
const VALORES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  tamano: { s: 'Chico', m: 'Mediano', l: 'Grande', xl: 'Muy grande' }, tono: { texto: 'Normal', suave: 'Suave' }, alto: { s: 'Poco', m: 'Medio', l: 'Mucho' },
};
const ROTULOS: Readonly<Record<string, string>> = { tamano: 'Tamaño', tono: 'Tono', alto: 'Alto' };
const SELECT = 'rounded-md border border-input bg-background px-2 py-1 text-sm';

function Flechas({ total, posicion, sube, baja, quita, quitable = true }: { total: number; posicion: number; sube: () => void; baja: () => void; quita: () => void; quitable?: boolean }) {
  const boton = 'px-1 disabled:opacity-30';
  return (
    <span className="flex gap-1 text-xs">
      <button type="button" aria-label="Subir" disabled={posicion === 0} onClick={sube} className={boton}>↑</button>
      <button type="button" aria-label="Bajar" disabled={posicion === total - 1} onClick={baja} className={boton}>↓</button>
      <button type="button" aria-label="Quitar" disabled={!quitable} onClick={quita} className={boton}>✕</button>
    </span>
  );
}

function Estilo({ e, manda }: { e: ElementoLibre; manda: (cambio: Record<string, string>) => void }) {
  const claves = ESTILOS[e.tipo];
  if (!claves) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {Object.entries(claves).map(([clave, valores]) => (
        <label key={clave} className="flex items-center gap-1 text-xs">
          <span>{ROTULOS[clave]}</span>
          <select value={String((e as Record<string, unknown>)[clave])} onChange={(x) => { manda({ [clave]: x.target.value }); }} className={SELECT} data-prueba="estilo-libre" data-clave={clave}>
            {valores.map((v) => <option key={v} value={v}>{VALORES[clave]?.[v] ?? v}</option>)}
          </select>
        </label>
      ))}
    </div>
  );
}

interface PropsElemento { vista: VistaEditor; indice: number; base: string; e: ElementoLibre; lugar: { fila: number; columna: number; elemento: number }; total: number; manda: Manda }

function Contenido({ vista, indice, base, e, lugar, manda }: Omit<PropsElemento, 'total'>) {
  const ranura = (ruta: string) => vista.ranuras.find((r) => r.ruta === ruta);
  if (e.tipo === 'imagen') return <FotoEnSeccion vista={vista} lugar={{ bloque: indice, ...lugar }} imagen={e.imagen} />;
  if (e.tipo === 'titular' || e.tipo === 'texto' || e.tipo === 'promesa') {
    const r = ranura(`${base}.texto`);
    return r ? <Campo ranura={r} vista={vista} /> : null;
  }
  if (e.tipo === 'lista') {
    return (
      <div className="space-y-2">
        {e.items.map((_, k) => {
          const r = ranura(`${base}.items.${k}`);
          return r ? (
            <div key={r.ruta} className="flex items-start gap-1">
              <div className="flex-1"><Campo ranura={r} vista={vista} /></div>
              <button type="button" aria-label="Quitar renglón" disabled={e.items.length <= 1} onClick={() => { manda({ que: 'quita-renglon', ...lugar, renglon: k }); }} className="mt-6 px-1 text-xs disabled:opacity-30">✕</button>
            </div>
          ) : null;
        })}
        <button type="button" onClick={() => { manda({ que: 'agrega-renglon', ...lugar }); }} className="text-xs underline">Agregar renglón</button>
      </div>
    );
  }
  if (e.tipo === 'figura') {
    return (
      <select value={e.figura} onChange={(x) => { manda({ que: 'estilo', ...lugar, figura: x.target.value as typeof e.figura }); }} className={SELECT} aria-label="Imagen">
        {vista.catalogo.figuras.map((f) => <option key={f} value={f}>{FIGURAS[f] ?? f}</option>)}
      </select>
    );
  }
  if (e.tipo === 'boton') return <p className="text-xs text-muted-foreground">Lleva a «{vista.especificacion.accion.etiqueta}», la acción principal del negocio.</p>;
  return null;
}

function Elemento(p: PropsElemento) {
  const { e, lugar, total, manda } = p;
  return (
    <li className="space-y-2 rounded-md border border-border bg-background p-2" data-prueba="elemento-libre" data-tipo={e.tipo}>
      <div className="flex items-center justify-between text-xs font-medium">
        <span>{NOMBRES[e.tipo]}</span>
        <Flechas total={total} posicion={lugar.elemento}
          sube={() => { manda({ que: 'mueve-elemento', fila: lugar.fila, columna: lugar.columna, desde: lugar.elemento, hasta: lugar.elemento - 1 }); }}
          baja={() => { manda({ que: 'mueve-elemento', fila: lugar.fila, columna: lugar.columna, desde: lugar.elemento, hasta: lugar.elemento + 1 }); }}
          quita={() => { manda({ que: 'quita-elemento', ...lugar }); }} />
      </div>
      <Contenido {...p} />
      <Estilo e={e} manda={(cambio) => { manda({ que: 'estilo', ...lugar, ...cambio } as AccionLibre); }} />
    </li>
  );
}

function Columna({ vista, indice, fila, columna, elementos, manda }: { vista: VistaEditor; indice: number; fila: number; columna: number; elementos: readonly ElementoLibre[]; manda: Manda }) {
  return (
    <div className="space-y-2 rounded-md bg-muted/50 p-2" data-prueba="columna-libre">
      <p className="text-xs text-muted-foreground">Columna {columna + 1}</p>
      <ol className="space-y-2">
        {elementos.map((e, k) => (
          <Elemento key={`${k}-${e.tipo}`} vista={vista} indice={indice} base={`bloques.${indice}.filas.${fila}.columnas.${columna}.elementos.${k}`} e={e} lugar={{ fila, columna, elemento: k }} total={elementos.length} manda={manda} />
        ))}
      </ol>
      <select value="" onChange={(x) => { if (x.target.value) manda({ que: 'agrega-elemento', fila, columna, tipo: x.target.value as (typeof AGREGABLES)[number] }); }} className={`${SELECT} w-full`} data-prueba="agrega-elemento-libre">
        <option value="">Agregar elemento…</option>
        {AGREGABLES.map((t) => <option key={t} value={t}>{NOMBRES[t]}</option>)}
      </select>
      <FotoEnSeccion vista={vista} lugar={{ bloque: indice, fila, columna }} />
    </div>
  );
}

export function PanelLibre({ vista, bloque }: { vista: VistaEditor; bloque: VistaBloque }) {
  const envia = useEditor((s) => s.envia);
  const b = vista.especificacion.bloques[bloque.indice] as Libre | undefined;
  if (b?.tipo !== 'libre') return null;
  const manda: Manda = (a) => { void envia({ tipo: 'parche', parche: { op: 'libre', bloque: bloque.indice, accion: a } }); };
  return (
    <div className="space-y-3" data-prueba="panel-libre">
      {b.filas.map((f, fi) => (
        <section key={fi} className="space-y-2 rounded-md border border-border p-2" data-prueba="fila-libre">
          <div className="flex items-center justify-between gap-2 text-sm font-medium">
            <span>Fila {fi + 1}</span>
            <label className="ml-auto flex items-center gap-1 text-xs font-normal">
              Columnas
              <select value={f.columnas.length} onChange={(x) => { manda({ que: 'columnas', fila: fi, columnas: Number(x.target.value) as 1 | 2 | 3 }); }} className={SELECT} data-prueba="columnas-libre">
                {[1, 2, 3].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <Flechas total={b.filas.length} posicion={fi} quitable={b.filas.length > 1}
              sube={() => { manda({ que: 'mueve-fila', desde: fi, hasta: fi - 1 }); }} baja={() => { manda({ que: 'mueve-fila', desde: fi, hasta: fi + 1 }); }} quita={() => { manda({ que: 'quita-fila', fila: fi }); }} />
          </div>
          {f.columnas.map((c, ci) => <Columna key={ci} vista={vista} indice={bloque.indice} fila={fi} columna={ci} elementos={c.elementos} manda={manda} />)}
        </section>
      ))}
      <select value="" onChange={(x) => { if (x.target.value) manda({ que: 'agrega-fila', posicion: b.filas.length, columnas: Number(x.target.value) as 1 | 2 | 3 }); }} className={`${SELECT} w-full`} data-prueba="agrega-fila-libre">
        <option value="">Agregar fila…</option>
        <option value="1">Con una columna</option>
        <option value="2">Con dos columnas</option>
        <option value="3">Con tres columnas</option>
      </select>
    </div>
  );
}

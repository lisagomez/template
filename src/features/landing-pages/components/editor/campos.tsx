'use client';

/**
 * Los campos de una sección. El texto libre se guarda al salir del campo y pasa el mismo filtro que el modelo; la
 * promesa no se escribe: se elige de la lista aprobada del negocio. Un ajuste solo ofrece los valores de su catálogo.
 */
import { useState } from 'react';
import { cn } from '@/shared/utils/cn';
import type { Ranura, VistaBloque, VistaEditor } from '../../services/editor';
import { ROTULOS_AJUSTE, rotuloCampo, rotuloValor } from '../../services/rotulos';
import { useEditor } from '../../store/editor';

const ENTRADA = 'w-full rounded-md border border-input bg-background px-2 py-1.5 text-sm';

/** Se monta de nuevo cuando cambia lo guardado (deshacer, otra versión): `Campo` le pone la clave. */
function CampoTexto({ ranura, porConfirmar }: { ranura: Ranura; porConfirmar: string }) {
  const envia = useEditor((s) => s.envia);
  const guardado = ranura.valor ?? '';
  const [valor, setValor] = useState(guardado);
  const falta = guardado === porConfirmar;
  const guarda = () => {
    const t = valor.trim();
    if (!t || t === guardado) { setValor(guardado); return; }
    void envia({ tipo: 'parche', parche: { op: 'texto', ruta: ranura.ruta, texto: t } });
  };
  return (
    <label className="block space-y-1 text-sm">
      <span className="font-medium">{rotuloCampo(ranura.campo)}{falta ? <span className="ml-2 text-xs font-semibold text-amber-700">Falta escribirlo</span> : null}</span>
      <textarea value={falta && valor === porConfirmar ? '' : valor} placeholder={falta ? 'Escríbelo aquí' : undefined} rows={ranura.campo.endsWith('titular') ? 2 : 3}
        maxLength={400} onChange={(e) => { setValor(e.target.value); }} onBlur={guarda} data-prueba="campo-texto" data-ruta={ranura.ruta}
        className={cn(ENTRADA, 'resize-y', falta && 'border-amber-500')} />
    </label>
  );
}

interface PropsPromesa { ranura: Ranura; promesas: VistaEditor['promesas']; etiqueta?: string; quitable?: boolean }

function CampoPromesa({ ranura, promesas, etiqueta, quitable = false }: PropsPromesa) {
  const envia = useEditor((s) => s.envia);
  const actual = promesas.find((p) => p.texto === ranura.valor)?.id ?? '';
  const elige = (claim: string) => {
    if (claim) void envia({ tipo: 'parche', parche: { op: 'promesa', ruta: ranura.ruta, claim } });
    else if (quitable) void envia({ tipo: 'parche', parche: { op: 'quita-promesa', ruta: ranura.ruta } });
  };
  return (
    <label className="block space-y-1 text-sm">
      <span className="font-medium">{etiqueta ?? rotuloCampo(ranura.campo)}</span>
      <select value={actual} onChange={(e) => { elige(e.target.value); }} className={ENTRADA} data-prueba="campo-promesa" data-ruta={ranura.ruta}>
        <option value="" disabled={!quitable}>{quitable ? 'Sin promesa' : 'Elige una promesa de la lista…'}</option>
        {promesas.map((p) => <option key={p.id} value={p.id}>{p.texto}</option>)}
      </select>
    </label>
  );
}

/** Una ranura en su campo: texto, promesa, o las dos cosas en el titular de la primera pantalla. */
export function Campo({ ranura, vista }: { ranura: Ranura; vista: VistaEditor }) {
  const porConfirmar = vista.catalogo.porConfirmar;
  const clave = `${ranura.ruta}|${ranura.valor ?? ''}`;
  if (ranura.clase === 'libre') return <CampoTexto key={clave} ranura={ranura} porConfirmar={porConfirmar} />;
  if (ranura.clase === 'promesa') return <CampoPromesa ranura={ranura} promesas={vista.promesas} quitable={ranura.campo === 'promesa'} />;
  return (
    <div className="space-y-2">
      <CampoTexto key={clave} ranura={ranura} porConfirmar={porConfirmar} />
      <CampoPromesa ranura={ranura} promesas={vista.promesas} etiqueta="…o usa una promesa de la lista" />
    </div>
  );
}

export function Ajustes({ bloque }: { bloque: VistaBloque }) {
  const envia = useEditor((s) => s.envia);
  const claves = Object.keys(bloque.catalogo) as (keyof VistaBloque['ajustes'])[];
  if (!claves.length) return null;
  const cambia = (clave: keyof VistaBloque['ajustes'], valor: string) => {
    const ajustes: Record<string, string | number> = { ...bloque.ajustes };
    if (valor === '') delete ajustes[clave];
    else ajustes[clave] = clave === 'columnas' ? Number(valor) : valor;
    void envia({ tipo: 'parche', parche: { op: 'ajustes', bloque: bloque.indice, ajustes } });
  };
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold">Diseño de la sección</legend>
      {claves.map((clave) => (
        <label key={clave} className="flex items-center justify-between gap-3 text-sm">
          <span>{ROTULOS_AJUSTE[clave] ?? clave}</span>
          <select value={String(bloque.ajustes[clave] ?? '')} onChange={(e) => { cambia(clave, e.target.value); }} data-prueba="ajuste" data-clave={clave}
            className="w-40 rounded-md border border-input bg-background px-2 py-1">
            <option value="">Como el diseño</option>
            {(bloque.catalogo[clave] ?? []).map((v) => <option key={String(v)} value={String(v)}>{rotuloValor(clave, v)}</option>)}
          </select>
        </label>
      ))}
    </fieldset>
  );
}

'use client';

/**
 * El editor visual de una landing, a pantalla completa: a la izquierda las secciones, al centro la página real y a la
 * derecha lo editable de la sección elegida. Cada cambio es una versión que se guarda sola y se puede deshacer.
 *
 * Va por encima de la ventana de la capa (z-50) porque la página necesita el ancho: con los paneles de la capa el
 * lienzo quedaba en ~260 px. La capa sigue montada debajo, y su velo de avisos y confirmaciones (z-60) queda encima.
 */
import Link from 'next/link';
import { useEffect } from 'react';
import { useEditor } from '../../store/editor';
import { BarraEditor } from './barra-editor';
import { Lienzo } from './lienzo';
import { ListaBloques } from './lista-bloques';
import { PanelBloque } from './panel-bloque';
import { PanelComentarios } from './panel-comentarios';
import { PanelHistorial } from './panel-historial';
import { PanelPublicar } from './panel-publicar';
import { PanelRevision } from './panel-revision';
import { PanelVideo } from './panel-video';

function Marco({ prueba, children }: { prueba: string; children: React.ReactNode }) {
  return <div className="fixed inset-0 z-50 flex flex-col gap-3 overflow-y-auto bg-background p-3 lg:overflow-hidden" data-prueba={prueba}>{children}</div>;
}

export function EditorLanding({ inquilino, id }: { inquilino: string; id: string }) {
  const { carga, vista, seleccion, dispositivo, abre, selecciona } = useEditor();
  useEffect(() => { void abre(inquilino, id); }, [abre, inquilino, id]);

  if (carga.tipo === 'fallo') {
    return (
      <Marco prueba="editor-fallo">
        <section className="m-auto space-y-3 text-center">
          <h1 className="text-lg font-semibold">No se pudo abrir la landing</h1>
          <p className="text-muted-foreground">{carga.mensaje}</p>
          <Link href="/landing-pages" className="text-sm underline">Volver a las landing pages</Link>
        </section>
      </Marco>
    );
  }
  if (!vista) return <Marco prueba="editor-cargando"><p className="m-auto text-muted-foreground">Abriendo la landing…</p></Marco>;

  return (
    <Marco prueba="editor">
      <BarraEditor vista={vista} />
      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[13rem_minmax(0,1fr)_20rem]">
        <aside className="min-w-0 lg:overflow-y-auto"><ListaBloques vista={vista} /></aside>
        <div className="h-[70vh] min-w-0 lg:h-full">
          <Lienzo inquilino={inquilino} id={id} version={vista.version.numero} seleccion={seleccion} dispositivo={dispositivo} alElegir={selecciona}
            conHallazgos={[...new Set((vista.revision?.hallazgos ?? []).map((h) => h.bloque).filter((b): b is number => b !== null))]} />
        </div>
        <aside className="min-w-0 space-y-4 lg:overflow-y-auto lg:pr-1">
          <PanelRevision vista={vista} /><PanelComentarios vista={vista} /><PanelPublicar key={vista.version.numero} vista={vista} /><PanelBloque vista={vista} />
          <PanelVideo key={`video-${vista.landing.id}`} vista={vista} /><PanelHistorial vista={vista} />
        </aside>
      </div>
    </Marco>
  );
}

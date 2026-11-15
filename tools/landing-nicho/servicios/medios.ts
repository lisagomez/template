/**
 * El proceso de medios (spec 016, fase 7b): el ÚNICO que conoce las llaves de ElevenLabs, OpenAI y HeyGen. La galería y
 * el trío del video no las tienen: le piden aquí, por HTTP en 127.0.0.1 y con un secreto que le da quien lo levanta.
 * Antes de cada llamada, la puerta mira si el negocio lo encendió (en `.externos.json` de las landings), el tamiz, la
 * caché por huella, el tope del mes y anota la bitácora. Sin llave, ese servicio no se usa y se dice.
 */
import { createServer } from 'node:http';
import { atiendeMedios, cacheArchivo, creaAdaptadores, creaPuerta, leeExternos, libroArchivo } from '../../plano-video/dist/index.js';
import { exigeEntorno } from '../../trio/dist/a2a/index.js';
import { permisosDeArchivo } from '../dist/almacen/index.js';
import { rutas } from './comun.ts';

const r = rutas();
const config = leeExternos();
const llave = (id: keyof typeof config.servicios) => process.env[config.servicios[id].llave];
const puerta = creaPuerta({
  config, permisos: permisosDeArchivo(r.landings), libro: libroArchivo(r.medios), cache: cacheArchivo(r.medios),
  adaptadores: creaAdaptadores({ config, llaves: { elevenlabs: llave('elevenlabs'), 'openai-imagenes': llave('openai-imagenes'), heygen: llave('heygen') } }),
});
const servidor = createServer(atiendeMedios(puerta, exigeEntorno('MEDIOS_SECRETO')));
servidor.listen(Number(exigeEntorno('MEDIOS_PUERTO')), '127.0.0.1', () => {
  const con = (Object.keys(config.servicios) as (keyof typeof config.servicios)[]).filter((s) => Boolean(llave(s)));
  console.error(`[medios] en 127.0.0.1; con llave: ${con.length ? con.join(', ') : 'ninguno'}`);
});
for (const s of ['SIGINT', 'SIGTERM'] as const) process.on(s, () => { servidor.close(); process.exit(0); });

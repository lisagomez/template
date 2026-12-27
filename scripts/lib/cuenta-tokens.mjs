/**
 * El contador de tokens del presupuesto de contexto (`.claude/presupuesto-contexto.json`), uno solo para
 * `mide-contexto` y `revisa-memoria`: el aviso de la memoria tiene que dar la misma cifra que el gate que
 * después la pone en rojo.
 *
 * Con `gpt-tokenizer` instalado (opcional, no es dependencia del boilerplate) cuenta con BPE real; si no, con
 * el ratio calibrado que declara el presupuesto.
 */
export async function contador(calibracion) {
  const ratio = calibracion?.ratio_chars_por_token;
  try {
    // Sin extension: el `exports` del paquete mapea `./esm/*` a `./esm/*.js`, asi que
    // pedirlo con `.js` resuelve a `.js.js` y falla en silencio hacia el modo estimado.
    const { encode } = await import('gpt-tokenizer/esm/encoding/o200k_base');
    return { cuenta: (texto) => encode(texto).length, metodo: 'BPE real (o200k_base, `gpt-tokenizer` presente)' };
  } catch {
    return {
      cuenta: (texto) => Math.round(texto.length / ratio),
      metodo: `estimado: chars / ${ratio} — ${calibracion?.margen ?? 'margen no declarado'}`,
    };
  }
}

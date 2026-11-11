/**
 * Qué parte de una captura cae en una banda de color, píxel a píxel y en el navegador. Lo usan
 * `capturas.mjs` y el medidor del Supervisor de landings: la regla del naranja se mide igual en los dos.
 *
 * QUÉ CUENTA COMO NARANJA. Un píxel con tono entre 10° y 40°, saturación ≥ 0,45 y luminosidad entre
 * 0,30 y 0,80 (HSL). Cubre toda la escala `--orange-300…800` y también el ámbar de los avisos: cuenta
 * de más, nunca de menos.
 */
export const BANDA_NARANJA = { tonoMin: 10, tonoMax: 40, saturacionMin: 0.45, luzMin: 0.3, luzMax: 0.8 };

/** Corre en el navegador: dibuja la captura en un canvas y cuenta los píxeles de la banda. */
export async function proporcionColor(pagina, png, banda = BANDA_NARANJA) {
  return pagina.evaluate(async ([b64, b]) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const { data } = ctx.getImageData(0, 0, c.width, c.height);
    let dentro = 0;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i] / 255, g = data[i + 1] / 255, a = data[i + 2] / 255;
      const max = Math.max(r, g, a), min = Math.min(r, g, a), l = (max + min) / 2, d = max - min;
      if (d === 0 || l < b.luzMin || l > b.luzMax) continue;
      const s = d / (1 - Math.abs(2 * l - 1));
      let h = max === r ? ((g - a) / d) % 6 : max === g ? (a - r) / d + 2 : (r - g) / d + 4;
      h = (h * 60 + 360) % 360;
      if (s >= b.saturacionMin && h >= b.tonoMin && h <= b.tonoMax) dentro++;
    }
    return dentro / (data.length / 4);
  }, [png.toString('base64'), banda]);
}

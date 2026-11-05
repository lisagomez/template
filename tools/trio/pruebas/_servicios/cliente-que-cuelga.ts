/** Un cliente que pide, imprime el id y se muere a media corrida, como el bot del 12 de julio. */
import { creaClienteA2A, emiteToken, exigeEntorno, verificadorDe } from '../../dist/a2a/index.js';

const cliente = creaClienteA2A({
  urlTarjeta: `${exigeEntorno('TRIO_URL_ORQUESTADOR')}/.well-known/agent-card.json`,
  token: (inq) => emiteToken(exigeEntorno('TRIO_SECRETO_CLIENTES'), { tenant: inq, servicio: 'orquestador', skills: ['pide'], exp: Date.now() + 60_000 }),
  verificador: verificadorDe(JSON.parse(exigeEntorno('TRIO_PUBLICAS')) as Record<string, string>),
});
const v = await cliente.envia('acme', 'pide', { departamento: 'demo', entrada: { modo: 'lento' } });
console.log(v.id);
process.exit(0);

"""Conteo DIRECTO de las consultas doradas de un tenant: SQL propio sobre sus CSV crudos, sin dbt, sin marts, sin la capa.

Es el comparador independiente del preflight: si MetricFlow y este conteo coinciden, la coincidencia no puede venir de
compartir un error de modelado. Las reglas de negocio se escriben aquí de nuevo (las mismas de `directo.py` del Estudio):
- venta neta de una línea = cantidad × precio_unitario × (1 − descuento_pct); solo pedidos 'Completado';
- periodo comparable = enero a septiembre de cada año.

Uso:  python -I directo-doradas.py <dir con los CSV del tenant>   → JSON {clave: valor} en stdout
"""
import json
import sys

import duckdb

R = sys.argv[1]
c = duckdb.connect()
for t in ["pedidos", "lineas_pedido"]:
    c.execute(f"create view {t} as select * from read_csv_auto('{R}/{t}.csv', header = true)")
uno = lambda s: c.execute(s).fetchone()[0]  # noqa: E731
c.execute("""create view l as
  select p.pedido_id, cast(p.fecha as date) f, p.canal, p.estatus,
         x.cantidad * x.precio_unitario * (1 - x.descuento_pct) vn, x.cantidad * x.costo_unitario co
  from pedidos p join lineas_pedido x on x.pedido_id = p.pedido_id""")
c.execute("create view ok9 as select *, year(f) a from l where estatus = 'Completado' and month(f) <= 9")
d = {}
for a in (2025, 2026):
    d[f"ventas_{a}"] = uno(f"select sum(vn) from ok9 where a = {a}")
    d[f"margen_{a}"] = uno(f"select 100 * (sum(vn) - sum(co)) / sum(vn) from ok9 where a = {a}")
    d[f"pedidos_{a}"] = uno(f"select count(distinct pedido_id) from ok9 where a = {a}")
    d[f"ticket_{a}"] = d[f"ventas_{a}"] / d[f"pedidos_{a}"]
    d[f"ecommerce_pct_{a}"] = uno(f"select 100 * sum(vn) filter (where canal = 'E-commerce') / sum(vn) from ok9 where a = {a}")
print(json.dumps({k: float(v) for k, v in d.items()}))

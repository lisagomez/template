{#
  Spec 021, TAR-18: la fuente de las vistas de Jira. Lee los agregados que deja la actualización de la plataforma en la
  carpeta de Jira del tenant (GN_JIRA), CADA VEZ que se consulta: las vistas no copian nada, así que la diaria se ve sin
  reconstruir la capa y desconectar no deja nada aquí.

  La carpeta lleva siempre `vacio.json` ({}), sin datos: DuckDB no acepta un patrón sin archivos, y un tenant sin Jira
  tiene que poder construir y consultar la capa (sale sin filas). Con Jira conectado, `metricas.json` trae los grupos
  ya filtrados por el mínimo de 3 personas. El esquema va escrito: un grupo oculto no trae medidas y la inferencia no
  vería sus columnas. Ninguna columna es una persona: solo cuántas había en cada grupo.
#}
{% macro jira_fuente() -%}
read_json('{{ env_var("GN_JIRA") }}/*.json', format = 'auto', columns = {
  calculado: 'VARCHAR',
  proyectos: 'STRUCT(proyecto VARCHAR, nombre VARCHAR, visible BOOLEAN, motivo VARCHAR)[]',
  tableros: 'STRUCT(proyecto VARCHAR, tablero BIGINT, nombre VARCHAR, tipo VARCHAR, visible BOOLEAN, motivo VARCHAR, sprints STRUCT(visibles INTEGER, total INTEGER), comprometido STRUCT(puntos DOUBLE, tickets INTEGER, sinEstimar INTEGER), terminado STRUCT(puntos DOUBLE, tickets INTEGER, sinEstimar INTEGER), arrastre STRUCT(puntos DOUBLE, tickets INTEGER, sinEstimar INTEGER))[]',
  sprints: 'STRUCT(proyecto VARCHAR, tablero BIGINT, sprint BIGINT, nombre VARCHAR, cierre VARCHAR, visible BOOLEAN, motivo VARCHAR, comprometido STRUCT(puntos DOUBLE, tickets INTEGER, sinEstimar INTEGER), terminado STRUCT(puntos DOUBLE, tickets INTEGER, sinEstimar INTEGER), arrastre STRUCT(puntos DOUBLE, tickets INTEGER, sinEstimar INTEGER))[]',
  ciclo: 'STRUCT(proyecto VARCHAR, etiqueta VARCHAR, mes VARCHAR, visible BOOLEAN, motivo VARCHAR, tickets INTEGER, sinInicio INTEGER, sumaDias DOUBLE)[]',
  backlog: 'STRUCT(proyecto VARCHAR, etiqueta VARCHAR, mes VARCHAR, visible BOOLEAN, motivo VARCHAR, tamano STRUCT(puntos DOUBLE, tickets INTEGER, sinEstimar INTEGER), sumaEdadDias DOUBLE)[]'
})
{%- endmacro %}

-- Un hallazgo que ya no se reproduce se QUITA de hallazgos_motor.csv: si no, taparía una falla futura sin que nadie
-- lo vea. Esta prueba falla con cada hallazgo que ninguna prueba encuentra ya. Uno atado a unos términos que esta
-- corrida no trae (p. ej. `estratega` con --sin-estratega) no se puede comprobar y no cuenta.
select h.* from {{ ref('hallazgos_motor') }} h
where (h.terminos is null or exists (select 1 from {{ ref('dim_corrida') }} k where k.caso_id = h.caso_id and k.terminos = h.terminos))
  and not exists (select 1 from ({{ hallazgos_cubiertos() }}) v
                  where v.prueba = h.prueba and v.caso_id = h.caso_id and v.terminos is not distinct from h.terminos
                    and v.libro_id is not distinct from h.libro_id and v.desde is not distinct from h.desde
                    and v.hasta is not distinct from h.hasta)

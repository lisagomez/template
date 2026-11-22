-- expand · t25_anotaciones: notas del analista sobre un documento. Solo agrega; ninguna lectura existente cambia.
create table if not exists t25_anotaciones (id integer primary key autoincrement, documento text not null, nota text not null, autor text not null, en text not null);
create index if not exists idx_t25_anotaciones_documento on t25_anotaciones (documento);

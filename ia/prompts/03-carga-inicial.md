# 03 · HU-01 Carga inicial del CSV

Implementa la carga inicial:
- Módulo `load` con `POST /load` (sin token) **y** un script `npm run load` (ts-node o `nest start --entryFile`) que reutilice el mismo servicio.
- Lee `data/productos.csv` (ruta configurable por variable de entorno con valor por defecto relativo al repo), parsea con `csv-parse`, hace trim.
- Upsert de categorías → subcategorías → productos (por `upcCode`), en transacción o por lotes. Ejecutarla 2 veces NO debe duplicar nada.
- Aplica las decisiones sobre anomalías del CSV que tomamos en el paso 01.
- Crea/upsert los usuarios admin y manager de CLAUDE.md.
- Devuelve resumen: `{ categories, subCategories, products, users, rowsRead, warnings[] }`.
- Fechas del CSV se guardan como UTC.

Pruébalo: corre la carga 2 veces y muéstrame que los conteos en BD (SELECT COUNT) no cambian. Propuesta de commit.

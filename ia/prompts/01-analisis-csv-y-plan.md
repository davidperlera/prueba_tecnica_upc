# 01 · Análisis del CSV y plan de trabajo  (usar Plan Mode: Shift+Tab)

Lee CLAUDE.md completo. Luego analiza `data/productos.csv` con un script rápido (no lo cargues aún a la BD) y repórtame:
1. Total de filas (sin encabezado) y columnas detectadas.
2. UpcCode: cuántos no tienen exactamente 12 dígitos, cuántos tienen ceros a la izquierda, cuántos están duplicados (lista ejemplos).
3. Cuántas categorías y subcategorías distintas hay; si algún SubCategoryCode aparece bajo más de una CategoryCode.
4. Campos vacíos por columna, espacios extra, fechas que no cumplan ISO 8601 UTC.
5. Id del CSV: ¿es único?

Con base en eso, propón cómo manejar cada anomalía respetando "cargar todas las filas tal como vienen" y "UpcCode único", y dame 2 opciones cuando haya conflicto. NO decidas por mí.

Después escribe el plan de implementación por pasos (alineado a los prompts 02–10) en `ia/planes/01-plan-general.md`, incluyendo los hallazgos del CSV. No escribas código de la app todavía.

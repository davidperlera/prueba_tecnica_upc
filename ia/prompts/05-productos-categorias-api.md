# 05 · HU-02 / HU-04 API de productos y categorías

Implementa en `api/`:
- `ProductsModule` con los endpoints del contrato (GET list, GET :id, POST, PUT y PATCH :id, GET :id/delete). Escrituras con `@Roles('admin')`.
- DTOs con class-validator: `upcCode` (string de 12 dígitos, obligatorio), `categoryCode`, `subCategoryCode` (obligatorios), `upcDescription`, fechas ISO 8601 y auditoría opcionales según "Decisiones tomadas". `ValidationPipe` global con whitelist; 400 que diga qué campo falta.
- Validar que la subcategoría pertenezca a la categoría (400), UPC duplicado (409), id inexistente (404).
- Respuesta de producto: `{ id, upcCode (string 12 díg.), upcDescription, categoryCode, subCategoryCode, dateAdded, updatedDate, addedBy, modifiedBy }` con fechas `YYYY-MM-DDTHH:mm:ssZ`.
- `CategoriesModule` solo lectura: `GET /categories` y `GET /categories/:categoryCode/subcategories` (404 si no existe la categoría).
- Filtro global de excepciones: formato `{ statusCode, message, error, detail }`; en errores 500 incluye el mensaje técnico y el stack (lo pide HU-02 #10). Mapea errores de Prisma P2002→409, P2025→404, P2003→400.

Pruebas curl: listar como manager (200), crear como manager (403), crear sin upcCode (400), UPC duplicado (409), subcategoría de otra categoría (400), editar, borrar, id inexistente (404). Propuesta de commit.

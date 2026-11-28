# 07 · Front: listado, detalle, formulario y borrado

En `web/`:
- `/products`: tabla con UpcDescription, UpcCode, Categoría, SubCategoría, fecha de alta y fecha de modificación (formato legible, valor UTC). Acciones Ver / Editar / Eliminar. Botón "Nuevo producto".
- Si el rol es **manager**: ocultar Nuevo, Editar y Eliminar (HU-04 #3).
- `/products/[id]`: detalle completo; 404 de la API → mensaje "El producto no existe".
- `/products/new` y `/products/[id]/edit`: formulario compartido.
  - Select de Categoría (GET /categories) y select de SubCategoría (GET /categories/:code/subcategories).
  - Validación en Front: upcCode (12 dígitos), categoryCode y subCategoryCode obligatorios, con mensaje por campo.
  - Antes de enviar en "nuevo": obtener el listado completo y avisar si el UPC ya existe (HU-02 #5). La API valida igual.
  - Enviar también dateAdded, addedBy, updatedDate, modifiedBy (ISO UTC, usuario de la sesión) tal como se ven en pantalla.
  - Al guardar: confirmación y volver al listado actualizado.
- Eliminar: confirmación (modal o confirm), llamada a `GET /products/:id/delete` con token en el body, y quitar la fila del listado.
- Mostrar errores de la API (400/403/404/409/500) de forma clara.

Propuesta de commit (puedes dividir en 2 commits: listado/detalle y formulario/borrado).

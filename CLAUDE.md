## Reglas de negocio

- El historial de precios solo registra un nuevo entry cuando el precio realmente cambia (si se edita el filamento sin cambiar el precio, no se crea registro).
- Cuando el precio se borra (se pone en null/vacío) al editar un filamento, no se crea registro de historial.
- Las entradas del historial creadas desde el modal de edición general (PATCH) no llevan nota. Solo las creadas explícitamente desde el modal de historial pueden llevar nota.
- La variación porcentual se muestra en rojo para subidas y verde para bajas (desde la perspectiva del fabricante, una suba de precio es negativa).
- El campo `pricePerKg` en `Filament` siempre refleja el precio más reciente del historial. Al agregar una entrada via POST /price-history, se actualiza el filamento en la misma transacción.

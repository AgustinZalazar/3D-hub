# 3D-HUB — Reglas del proyecto

## Stack
- Next.js 14 (App Router) + TypeScript + Prisma + SQLite + Tailwind
- DB en `data/3dhub.db`
- PM2 corre el servidor en producción (ver nota abajo)

## Convenciones de código
- Variables CSS para colores de texto: `var(--t1)`, `var(--t2)`, `var(--t3)`
- Componentes por módulo en `components/<módulo>/`
- Server components para pages, client components para interactividad
- Sin comentarios innecesarios

## Reglas de negocio

### Filamentos / Insumos
- El campo `category` en `Filament` puede ser: `filament` | `resin` | `material`
- La calculadora toma el precio de `pricePerKg` del modelo `Filament` directamente desde DB

### Historial de precios
- Solo se registra una entrada en `FilamentPriceHistory` cuando el precio realmente cambia
- Si se edita el filamento sin cambiar el precio, no se crea registro
- Cuando el precio se borra (null/vacío), no se crea registro de historial
- Las entradas creadas desde el PATCH general no llevan nota; solo las del modal de historial pueden llevar nota
- Variación porcentual: rojo = suba de precio (negativo para el fabricante), verde = baja
- `pricePerKg` en `Filament` siempre refleja el precio más reciente. Al agregar una entrada via POST /price-history, se actualiza el filamento en la misma transacción (Prisma `$transaction`)

## Deploy / Migraciones
- Después de mergear nuevas migraciones: `npx prisma migrate deploy` en el servidor
- Si se agregan modelos nuevos: `npx prisma generate` para regenerar el cliente (requiere parar PM2 en Windows por DLL locking)
- PM2 bloquea el engine DLL de Prisma en Windows — siempre parar PM2 antes de `prisma generate`

## Worktrees (multi-agente)
- Los worktrees se crean en `C:\Users\agust\OneDrive\Documents\Projects\3D-HUB-wt\`
- Limpiar con `git worktree remove` después de cada merge

# La Sirena — Beauty Studio

**Creador:** Josué Martínez — [@josuemtzruiz](https://github.com/josuemtzruiz)

Web de reservas de un estudio de belleza en Hermosillo, en vivo en [lasirenahmo.com](https://www.lasirenahmo.com).
Página pública, reserva de uno o varios servicios, cuenta de clientas y panel del estudio.
Next.js (App Router) + Supabase (Postgres, Auth y Storage).

## Correrlo en tu computadora

Necesitas Node.js 20.9 o más nuevo y [Docker Desktop](https://www.docker.com/products/docker-desktop/) abierto. No toca la base de producción.

```bash
npm install
npm run db:start            # base local con datos de prueba; imprime las llaves
cp .env.example .env.local  # pega ahí la "anon key" y la "service_role key"
npm run dev                 # http://localhost:3000
```

Cuentas de prueba, todas con contraseña `sirena123`: `admin@sirena.test`, `lashista@sirena.test`, `maquillista@sirena.test` y `clienta@sirena.test`.
Los correos locales llegan a http://127.0.0.1:54324.

| Comando | Para qué |
|---|---|
| `npm run check` | Lint, tipos y build. Córrelo antes de subir cambios. |
| `npm run db:reset` | Borra la base **local** y la reconstruye con las migraciones y `seed.sql` |
| `npm run db:test` | Pruebas de permisos y reservas |
| `npm run db:stop` | Apaga la base local |

## Cómo está organizado

```
src/
  app/          Rutas. Cada página junta componentes y pide los datos del servidor.
  components/
    home/       Secciones de la página pública
    booking/    Reserva: servicios → profesional → fecha → confirmar
    account/    Entrar, mis citas, mis datos
    admin/      Panel; una pestaña por archivo y sus consultas en queries.ts
    layout/     Encabezado, pie, proveedores
    ui/         Piezas reutilizables (Modal, campos, avisos)
  hooks/        useUser, useAction
  lib/          Funciones sin interfaz (fechas, precios, recordatorios…)
supabase/
  migrations/   La historia de la base de datos
  tests/        Pruebas de la base
```

Tres reglas:

1. **Las reservas se deciden en la base.** Precio, duración, traslapes y límites viven en funciones de Postgres (`book_appointment`, `get_available_slots`…). La interfaz solo muestra.
2. **La base se cambia con migraciones**, nunca a mano en el panel de Supabase: `npx supabase migration new nombre`, escribes el SQL, `npm run db:reset` y `npm run db:test`.
3. **Colores y botones salen de `globals.css`.** Ya cumplen contraste AA en claro y oscuro.

Para publicar, sigue [docs/PUBLICAR.md](docs/PUBLICAR.md).

## Imágenes

| Servicios | Fecha y hora |
|---|---|
| ![Servicios](docs/screenshots/reserva-servicios.png) | ![Fecha](docs/screenshots/reserva-fecha.png) |

| Reserva lista | Panel |
|---|---|
| ![Reserva lista](docs/screenshots/reserva-confirmada.png) | ![Panel](docs/screenshots/admin-overview.png) |

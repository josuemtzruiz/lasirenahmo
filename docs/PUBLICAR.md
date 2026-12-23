# Publicar cambios

`main` es lo que se ve en lasirenahmo.com: Vercel publica solo cada vez que cambia.

## Solo código

1. Trabaja en una rama y corre `npm run check`.
2. Únela a `main`.

## Código y base de datos

1. Prueba la migración en local: `npm run db:reset` y `npm run db:test`.
2. Respalda, si ya hay datos reales. Guarda los archivos fuera del repositorio, porque traen datos de clientas:

```bash
npx supabase db dump -f respaldo-esquema.sql
npx supabase db dump --data-only -f respaldo-datos.sql
```

3. Revisa qué se va a aplicar. Debe listar solo lo nuevo:

```bash
npx supabase db push --dry-run
```

4. Aplícalo y enseguida une la rama a `main`:

```bash
npx supabase db push
```

La primera vez en cada computadora: `npx supabase login` y `npx supabase link --project-ref dbhydrqbvwecaicesgca`.

## Variables en Vercel

Settings → Environment Variables, para Production. Después de cambiarlas hay que volver a desplegar.

| Variable | Valor |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API |
| `NEXT_PUBLIC_APP_URL` | `https://www.lasirenahmo.com` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API Keys. Secreta: da acceso a todo. |
| `CRON_SECRET` | Una clave larga al azar (`openssl rand -hex 32`) |
| `GREEN_API_ID_INSTANCE`, `GREEN_API_API_TOKEN` | GreenAPI → tu instancia: `idInstance` y `apiTokenInstance` |

Las cuatro últimas solo se usan para el recordatorio diario automático. Las reservas y los botones de WhatsApp del panel funcionan sin ellas.

## Supabase

Authentication → URL Configuration → Redirect URLs debe incluir `https://www.lasirenahmo.com/**`.

# Publicar la versión nueva

La base y el código nuevo van **juntos**: el código viejo no puede reservar con la base nueva, ni al revés. Hazlo cuando no haya clientas reservando. Son unos 15 minutos.

La migración `parche_seguridad` ya está aplicada en producción desde el 23 de diciembre de 2026.

## 1. Preparar (sin afectar el sitio)

En **Vercel → Settings → Environment Variables**, para Production:

| Variable | De dónde sale |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Ya deben estar |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API Keys. Es secreta. |
| `NEXT_PUBLIC_APP_URL` | `https://www.lasirenahmo.com` |
| `CRON_SECRET` | Inventa una clave larga (`openssl rand -hex 32`) |
| `GREEN_API_ID_INSTANCE`, `GREEN_API_API_TOKEN` | Tu cuenta de GreenAPI |

En **Supabase → Authentication**:

- URL Configuration → Redirect URLs: agrega `https://www.lasirenahmo.com/**`. Sin esto no funciona volver de Google ni cambiar la contraseña.
- Passwords: activa *Leaked password protection* (requiere plan Pro) y pon mínimo 8 caracteres.

## 2. Respaldar

```bash
npx supabase login
npx supabase link --project-ref dbhydrqbvwecaicesgca
npx supabase db dump -f respaldo-esquema.sql
npx supabase db dump --data-only -f respaldo-datos.sql
```

Guárdalos fuera del repositorio: traen datos de clientas.

## 3. Aplicar

La primera migración describe lo que producción ya tenía: solo se marca como hecha.

```bash
npx supabase migration repair --status applied 20261223000000
npx supabase db push --dry-run
```

El ensayo debe listar **solo** `20261223180000_motor_de_reservas.sql`. Si es así:

```bash
npx supabase db push
```

Enseguida une la rama `nueva-version` a `main` para que Vercel publique.

## 4. Revisar en el sitio

- [ ] Panel → Servicios: descripción, duración, categoría, fotos y profesionales de cada uno. Archiva los de prueba.
- [ ] Panel → Horarios: el de cada profesional.
- [ ] Reserva una cita de prueba con dos servicios, muévela y cancélala.
- [ ] Entra con Google.
- [ ] Panel → una cita futura → Recordar: que llegue el WhatsApp y que el enlace confirme.

## Si algo sale mal

En Vercel, *Instant Rollback* regresa el código, pero el código anterior **no puede reservar** con la base nueva. Lo normal es corregir hacia adelante con otra migración; el respaldo es el último recurso.

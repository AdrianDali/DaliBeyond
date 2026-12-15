# Beyond 2027 · Front

Front de **Beyond 2027 (Rennueva)**. Es una sola app de React + Vite con tres partes:

| Parte | Ruta | Para quién | Autenticación |
|---|---|---|---|
| App del invitado (B27 Pulse, contacto, muro) | `/b27/…` | Invitados, desde el enlace de WhatsApp | `Authorization: Guest <token>` |
| Pantallas del evento (muro y escenas del Challenge) | `/screen/:code` | TVs y proyectores | `Authorization: Screen <key>` |
| Panel de staff (tablero, invitados, moderación, leads, equipos) | `/staff/…` | Equipo de operación | Sesión de Django + CSRF |

El backend es el proyecto Django `BeyondRennuevaBack`. El contrato de la API está en `Back/docs/api.md`.

## Stack

React 19, Vite 8, MUI 9 (tema oscuro propio, ver `src/theme`), `@mui/x-charts`, React Router 7, axios, `qrcode.react` y `react-hot-toast`. Las pruebas usan Vitest + Testing Library.

## Arranque

```bash
cp .env.example .env    # ajusta VITE_PROXY_TARGET si Django no está en :8000
npm install
npm run dev             # http://localhost:5173
```

En desarrollo Vite reenvía `/api`, `/admin` y `/static` a Django. Así el front y la API comparten origen, y la cookie de sesión y el CSRF del panel de staff funcionan sin configurar CORS.

Otros scripts:

```bash
npm run build   # genera dist/
npm run lint
npm test        # vitest run
```

### Variables de entorno

| Variable | Default | Uso |
|---|---|---|
| `VITE_PROXY_TARGET` | `http://localhost:8000` | Backend para el proxy de desarrollo |
| `VITE_PORT` | `5173` | Puerto de `npm run dev` |
| `VITE_API_URL` | `/api/v1` | Base de la API |
| `VITE_ADMIN_URL` | `/admin/` | Enlace a Django Admin desde el panel |
| `VITE_MEDIA_URL` | `/media/` | Carpeta de videos de las escenas (`Scene.config.video` es relativo a esta URL) |

## Probar en local

Con la base de datos de prueba cargada (`python manage.py seed_demo` en el backend):

```bash
# Enlace de invitado (lo que llegaría por WhatsApp)
python manage.py guest_link                       # primer invitado con cubo asignado
python manage.py guest_link --email ana@empresa.mx
python manage.py guest_link --cube A7K2 --path assessment

# URLs de las pantallas, con su key. Rota solo las keys que ya no coinciden con .devkeys.json
python manage.py guest_link --screens
```

Los enlaces apuntan a `FRONTEND_URL` del backend (por defecto `http://localhost:5173`).

Para el panel de staff hace falta un usuario con `is_staff`. Créalo con `python manage.py createsuperuser` o en Django Admin. Después entra en `/staff/login`.

## Rutas

| Ruta | Pantalla |
|---|---|
| `/welcome/:token`, `/assessment/:token`, `/results/:slug/:token`, `/feedback/:token`, `/interest/:token`, `/challenge/:token` | Enlaces de WhatsApp: guardan el token y redirigen a `/b27` |
| `/b27` | Inicio del invitado |
| `/b27/pulse` · `/b27/pulse/:slug` · `/b27/pulse/:slug/resultado` | B27 Pulse: listado, cuestionario y resultado |
| `/b27/contacto` | Solicitud de información (lead) |
| `/b27/participa` | Muro de compromisos |
| `/enlace-invalido` | Token vencido o revocado |
| `/screen/:code?key=…` | Pantalla del evento. La key se guarda en el navegador y se quita de la URL |
| `/staff`, `/staff/invitados`, `/staff/moderacion`, `/staff/leads`, `/staff/equipos` | Panel de staff |

## Decisiones

- **Token del invitado.** Se guarda en `sessionStorage` y se quita de la URL al entrar. `index.html` declara `referrer: no-referrer` para que el token no se filtre a terceros.
- **Pantallas.** La key de cada pantalla se guarda en `localStorage` (`beyond.screenKey.<code>`). La pantalla sondea `GET /screens/me/state/` cada 2.5 s con `If-None-Match`; el servidor responde `304` si nada cambió. El muro pide solo los comentarios nuevos (`after`) y quita los que ya no están en `visible_ids`. Si la red falla, la pantalla conserva el último estado y muestra un aviso discreto. Usa Wake Lock y pantalla completa.
- **Panel de staff.** Usa la sesión de Django: axios envía `X-CSRFToken` a partir de la cookie `csrftoken`. Por eso **tiene que servirse en el mismo origen que la API**.
- **Errores.** Todas las llamadas rechazan con `ApiError` (`code`, `message`, `details`). El front decide siempre según `code`.

## Despliegue

`npm run build` y servir `dist/` con Nginx en el mismo dominio que Django:

```nginx
location /api/    { proxy_pass http://django; }
location /admin/  { proxy_pass http://django; }
location /static/ { alias /srv/beyond/static/; }
location /media/  { alias /srv/beyond/media/; }   # videos de las escenas
location /assets/ { root /srv/beyond/front; expires 1y; add_header Cache-Control "public, immutable"; }
location / {
  root /srv/beyond/front;
  try_files $uri /index.html;                      # SPA
  add_header Referrer-Policy no-referrer always;
  add_header Cache-Control "no-cache";
}
```

## Estructura

```
src/
  api/          clientes axios: guest, screens, staff
  components/   piezas compartidas (Panel, Overline, ScoreBar, estados)
  features/
    guest/      contexto del token, B27 Pulse, resultado, contacto, muro
    screens/    muro de compromisos y escenas del Challenge
    staff/      sesión, layout, tablero y páginas de operación
  hooks/        useAsync, usePolling (backoff y pausa en segundo plano), useDebounced
  theme/        paleta y tema MUI (variantes de botón bone y ghost)
  utils/        formato es-MX (zona America/Mexico_City) y storage
```

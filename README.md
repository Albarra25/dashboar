# Dashboard Homelab

Panel de control minimalista para microservicios Docker con HTTPS, autenticación y monitorización de estado.

## Stack

- **Frontend:** React + Vite + TailwindCSS
- **API:** Node.js + Express + Dockerode
- **Proxy:** Traefik v3 (SSL automático via Let's Encrypt + DuckDNS)
- **Seguridad:** HTTPS, Basic Auth, headers de seguridad, rate limiting

## Requisitos

- Docker y Docker Compose v2
- Puerto 80 y 443 abiertos en el router
- Cuenta DuckDNS con token
- Dominio DuckDNS configurado apuntando a tu IP pública

## Configuración inicial

### 1. DuckDNS

1. Ve a [DuckDNS](https://duckdns.org) e inicia sesión
2. Crea un dominio `servalv.duckdns.org`
3. Copia tu token
4. Configura tu router para reenviar puertos 80 y 443 al servidor

### 2. Generar contraseña para Basic Auth

```bash
# Opción 1: con htpasswd (ubuntu/debian)
sudo apt-get install apache2-utils
htpasswd -nbB admin "tu-contraseña-segura"

# Opción 2: con Docker
docker run --rm -ti xmartlabs/htpasswd admin "tu-contraseña-segura"
```

Copia el output completo (ej: `admin:$2y$10$...`).

### 3. Configurar variables de entorno

Edita `.env` en la raíz del proyecto:

```
DOMAIN=servalv.duckdns.org
ACME_EMAIL=tu-email@ejemplo.com
DUCKDNS_TOKEN=token-de-duckdns
TRAEFIK_AUTH=admin:$2y$10$hash-generado
```

## Levantar el sistema

```bash
cd homelab-dashboard
docker compose up -d
```

Espera ~30 segundos a que Traefik obtenga el certificado SSL.

Verifica:

```bash
docker compose ps
docker compose logs traefik
```

## Acceso

| Servicio | URL |
|---|---|
| Dashboard | `https://servalv.duckdns.org` |
| Jellyfin | `https://jellyfin.servalv.duckdns.org` |
| Portainer | `https://portainer.servalv.duckdns.org` |
| Traefik | `https://traefik.servalv.duckdns.org` |

Jellyfin, Portainer y Traefik requieren autenticación (usuario: `admin`, contraseña: la que configuraste).

## Añadir un nuevo servicio

### 1. API — registrar contenedor

Edita `api/server.js` y agrega el servicio al array:

```javascript
const services = [
  { id: 'jellyfin', name: 'Jellyfin', container: 'jellyfin' },
  { id: 'portainer', name: 'Portainer', container: 'portainer' },
  { id: 'tu-servicio', name: 'Tu Servicio', container: 'nombre-contenedor' },
]
```

### 2. Frontend — mostrar tarjeta

Edita `frontend/src/config.js`:

```javascript
const services = [
  { id: 'jellyfin', name: 'Jellyfin', url: 'https://jellyfin.servalv.duckdns.org', icon: '🎬', container: 'jellyfin' },
  { id: 'portainer', name: 'Portainer', url: 'https://portainer.servalv.duckdns.org', icon: '🐳', container: 'portainer' },
  { id: 'tu-servicio', name: 'Tu Servicio', url: 'https://tu-servicio.servalv.duckdns.org', icon: '🔧', container: 'nombre-contenedor' },
]
```

El `id` debe coincidir en ambos archivos.

### 3. Docker Compose — agregar contenedor

Añade el servicio a `docker-compose.yml` siguiendo el patrón de jellyfin/portainer:

```yaml
tu-servicio:
  image: tu-imagen
  container_name: nombre-contenedor
  restart: unless-stopped
  networks:
    - traefik
  labels:
    - "traefik.enable=true"
    - "traefik.http.routers.tu-servicio.rule=Host(`tu-servicio.${DOMAIN}`)"
    - "traefik.http.routers.tu-servicio.entrypoints=websecure"
    - "traefik.http.routers.tu-servicio.tls=true"
    - "traefik.http.routers.tu-servicio.tls.certresolver=letsencrypt"
    - "traefik.http.routers.tu-servicio.middlewares=auth,sec-headers,rate-limit"
    - "traefik.http.services.tu-servicio.loadbalancer.server.port=PUERTO"
    - "traefik.http.middlewares.auth.basicauth.users=${TRAEFIK_AUTH}"
```

### 4. Reconstruir y recargar

```bash
docker compose up -d --build
```

## Arquitectura

```
Internet → servalv.duckdns.org:443
    │
    ▼
  Traefik (reverse proxy + SSL)
    │
    ├── servalv.duckdns.org ────────── Frontend (Nginx) ──→ API (Docker socket)
    ├── jellyfin.servalv.duckdns.org ── Jellyfin
    ├── portainer.servalv.duckdns.org ── Portainer
    └── traefik.servalv.duckdns.org ─── Traefik dashboard
```

- Traefik termina SSL y redirige HTTP→HTTPS
- Frontend es público (muestra estado de servicios)
- API con acceso a Docker socket está aislada en red interna
- Servicios requieren autenticación Basic Auth

## Seguridad

- HTTPS con Let's Encrypt (certificados automáticos, renovación cada 90 días)
- Basic Auth para todos los servicios
- Headers de seguridad:
  - HSTS (1 año, incluyendo subdominios)
  - X-Content-Type-Options: nosniff
  - X-XSS-Protection
  - Referrer-Policy
- Rate limiting (100 req/s promedio, 50 burst)
- API con Docker socket NO expuesta públicamente
- Contenedores sin puertos expuestos al host (solo Traefik)

## Comandos útiles

```bash
# Ver logs
docker compose logs -f

# Recargar después de cambios
docker compose up -d --build

# Detener
docker compose down

# Detener y limpiar volúmenes
docker compose down -v

# Renovar certificado manualmente
docker compose exec traefik rm /letsencrypt/acme.json
docker compose restart traefik
```

## Solución de problemas

**Error: certificado no emitido**
- Verifica que el token DuckDNS sea correcto
- Asegura que puertos 80 y 443 estén abiertos
- Revisa `docker compose logs traefik`

**Error: API no responde**
- Verifica que `dashboard-api` esté corriendo: `docker compose ps`
- Revisa logs: `docker compose logs api`

**Servicio muestra "Offline"**
- Verifica que el nombre del contenedor en `api/server.js` coincida con `container_name` en docker-compose
- Asegura que el contenedor esté corriendo

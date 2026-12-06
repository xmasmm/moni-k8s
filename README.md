# KubePulse

[![CI](https://github.com/xmasmm/moni-k8s/actions/workflows/ci.yml/badge.svg)](https://github.com/xmasmm/moni-k8s/actions/workflows/ci.yml)

Panel de monitorización multi-clúster para Kubernetes con **Hermes**, un copiloto SRE que entiende el estado de tu flota y responde en lenguaje natural.

![Overview de la flota](docs/screenshots/overview.png)

> **Estado actual:** los datos de la flota (clústeres, nodos, pods, workloads, alertas, métricas y costes) son de demostración y viven en `lib/mock.ts`. El descubrimiento de clústeres vía kubeconfig ya está disponible en `/connections`, pero todavía no se consulta el API server para obtener datos reales.
>
> **Próximo paso:** usar `/connections` para descubrir los clústeres reales disponibles y, después, conectar la capa de datos en vivo para sustituir el mock por métricas, nodos, pods y eventos reales.

## Funcionalidades

- **Overview de la flota** con KPIs, gráficas interactivas de CPU/memoria, salud por clúster, top workloads, namespaces y actividad reciente.
- **Clústeres**: tarjetas por entorno, filtros y página de detalle con pestañas de resumen, workloads, nodos, eventos y alertas.
- **Conexiones**: descubre qué clústeres existen leyendo tus kubeconfig (`KUBECONFIG`, `KUBEPULSE_KUBECONFIG`, `KUBEPULSE_KUBECONFIG_DIR` o subiendo un archivo), sin exponer credenciales al navegador.
- **Workloads globales**: búsqueda, filtros por clúster/estado, ordenación por CPU, memoria o reinicios.
- **Alertas** con severidad, reconocimiento local y priorización sugerida.
- **Hermes AI**:
  - Panel lateral disponible en toda la app con `⌘J` / `Ctrl+J`.
  - Espacio de trabajo completo en `/hermes`.
  - Contexto automático del clúster o de toda la flota en cada mensaje.
  - Modo demo local sin claves ni servicios externos.
  - Conexión con OpenAI, Anthropic, Ollama o cualquier endpoint compatible con Chat Completions.
  - Respuestas con markdown, bloques de código copiables y chips de contexto.
- **Buscador global** con `⌘K` / `Ctrl+K`.
- Diseño dark moderno, responsive, con animaciones suaves y estados vacíos cuidados.

## Capturas

| Detalle de clúster | Hermes AI |
| --- | --- |
| ![Detalle de clúster](docs/screenshots/cluster-detail.png) | ![Hermes AI](docs/screenshots/hermes.png) |

## Stack

| Capa | Tecnología |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack) + React 19 |
| Lenguaje | TypeScript estricto |
| Estilos | Tailwind CSS 3.4 |
| Iconos | lucide-react |
| Gráficas | SVG propios (sin librerías de charting) |
| IA | API route de Next.js + proveedores configurables |

Sin dependencias de UI externas ni fuentes remotas: el proyecto compila y funciona offline una vez instalado.

## Arranque

Requisitos: Node.js 20.9+ (el repo incluye `.nvmrc` con Node 22) y npm.

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

```bash
npm run build   # build de producción
npm start       # servir el build
npm run typecheck
```

## Desarrollo y CI

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo con Turbopack y recarga en caliente. |
| `npm run build` | Build de producción (Turbopack). |
| `npm start` | Sirve el build de producción. |
| `npm run typecheck` | Comprueba los tipos con `tsc --noEmit`. |

Cada push a `main` y cada pull request ejecutan [`.github/workflows/ci.yml`](.github/workflows/ci.yml): instalación con `npm ci`, `typecheck` y `build` sobre Node 22. **Todavía no hay tests automatizados** (ni unitarios ni E2E); el CI es la red de seguridad actual.

## Hermes: cómo conectarlo a una IA real

1. Entra en **Hermes → Configurar** (o en el icono de ajustes del panel lateral).
2. Elige un proveedor:

| Proveedor | Modelo por defecto | URL base por defecto |
| --- | --- | --- |
| Demo local | `hermes-core` | — |
| OpenAI | `gpt-4o-mini` | `https://api.openai.com/v1` |
| Anthropic | `claude-sonnet-4-20250514` | `https://api.anthropic.com` |
| Ollama / compatible | `llama3.1` | `http://localhost:11434/v1` |

3. Rellena la API key y el modelo si quieres cambiarlos.
4. Guarda. La configuración se almacena en `localStorage` de tu navegador.

La petición viaja a `/api/hermes`, que añade el contexto de la flota y llama al proveedor. Las claves nunca se incluyen en el bundle del cliente, pero sí pasan por el servidor de Next.js. Para producción:

- Define `OPENAI_API_KEY` o `ANTHROPIC_API_KEY` en el servidor y deja el campo de la clave vacío.
- Elimina el almacenamiento de claves en `localStorage` si tu política lo requiere.
- Añade autenticación y rate limiting a `/api/hermes`.

Copia `.env.example` a `.env.local` si quieres usar las claves del servidor.

## Datos de demostración

**Todo lo que muestra el dashboard es demo.** Ninguna vista de Overview, Clústeres, Workloads o Alertas consulta todavía un clúster real: los datos viven en `lib/mock.ts` y son deterministas, de modo que servidor y cliente renderizan lo mismo (sin errores de hidratación).

- 4 clústeres AKS en distintas regiones, 26 nodos y 913 pods.
- 32 workloads con estados realistas (CrashLoopBackOff, ImagePullBackOff, Pending...).
- 12 alertas, eventos, métricas de 24 h y nodos con presión de memoria.
- La única parte que lee información real es `/connections`, y lo hace solo a nivel de metadatos del kubeconfig.

## Descubrir clústeres vía kubeconfig

La página **Conexiones** (`/connections`) lee los kubeconfig disponibles en el servidor y muestra los contextos y clústeres que contienen. **Estado: implementado.** No conecta todavía al API server: es el primer paso para saber qué clústeres hay antes de construir la capa de datos real.

Orden de búsqueda:

1. `KUBEPULSE_KUBECONFIG` (archivo o lista separada por `;` en Windows y `:` en macOS/Linux).
2. `KUBECONFIG`.
3. `KUBEPULSE_KUBECONFIG_DIR` (directorio o lista de directorios).
4. `~/.kube/config`.
5. `~/.kube/configs/*`.

También puedes subir o pegar un kubeconfig desde la propia página. Se procesa en memoria, no se escribe en disco y desaparece al actualizar.

Ejemplo en `.env.local`:

```bash
KUBEPULSE_KUBECONFIG=C:\Users\tu-usuario\.kube\config
# o bien
KUBEPULSE_KUBECONFIG_DIR=C:\kubeconfigs
```

La API está en `GET /api/connections` (escaneo del servidor) y `POST /api/connections` (kubeconfig pegado/subido). Solo devuelve contexto, nombre de clúster, servidor, namespace, usuario y tipo de autenticación. Nunca certificados, tokens, contraseñas ni variables de entorno de plugins `exec`.

La implementación vive en `lib/kubeconfig/`: `discover.ts` resuelve rutas y lee archivos, `parse.ts` normaliza el YAML y `types.ts` define el contrato.

### Próximo paso

1. **Descubrir los clústeres reales** desde `/connections` (ya implementado): leer los kubeconfig y revisar qué contextos existen.
2. **Conectar esos clústeres al API server** con `@kubernetes/client-node` (u otro backend) manteniendo los tipos de `lib/types.ts` y el mismo enfoque server-side.
3. **Sustituir el mock** de forma progresiva por datos reales de nodos, pods, workloads, eventos y métricas.

## Despliegue

La app está pensada para un host con acceso al sistema de archivos (Node.js, contenedor o servidor propio), porque `/connections` descubre kubeconfig leyendo rutas del servidor. En plataformas serverless (por ejemplo Vercel) `~/.kube/config` no existe: usa la subida o el pegado de kubeconfig desde `/connections`.

Antes de exponerla públicamente:

- Define `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` en el entorno del servidor y deja vacío el campo de clave del navegador.
- Añade autenticación y rate limiting a `/api/hermes` y `/api/connections`.
- Restringe la `baseUrl` de Hermes a una allowlist: hoy acepta cualquier URL y la petición la hace el servidor (riesgo de SSRF).

No hay configuración específica para Vercel ni Docker; `npm run build` + `npm start` es suficiente en cualquier host Node.

## Estructura

```text
app/
  page.tsx                  # Overview de la flota
  clusters/                 # Listado y detalle de clústeres
  connections/              # Descubrimiento de clústeres vía kubeconfig
  workloads/                # Explorador global de workloads
  alerts/                   # Centro de alertas
  hermes/                   # Espacio de trabajo del copiloto
  api/hermes/route.ts       # Proxy de IA + contexto de la flota
  api/connections/route.ts  # Descubrimiento de kubeconfig
components/
  shell/                    # Sidebar, topbar, command palette
  dashboard/                # Tarjetas del overview
  clusters/                 # Detalle, nodos, alertas, métricas
  connections/              # Vista de conexiones detectadas
  workloads/                # Tabla y explorador
  alerts/                   # Centro de alertas
  hermes/                   # Panel, chat, ajustes, markdown
  charts/ ui/               # Gráficas y primitivas visuales
lib/
  mock.ts                   # Datos simulados deterministas
  kubeconfig/               # Descubrimiento y parseo de kubeconfig
  hermes/                   # Contexto, motor demo y configuración
  types.ts utils.ts chart.ts
docs/screenshots/           # Capturas usadas en el README
.github/workflows/ci.yml    # CI: typecheck + build
.env.example                # Variables de entorno soportadas
.nvmrc                      # Versión de Node recomendada (22)
LICENSE                     # MIT
```

## Atajos

| Atajo | Acción |
| --- | --- |
| `⌘K` / `Ctrl+K` | Buscador global |
| `⌘J` / `Ctrl+J` | Abrir/cerrar Hermes |
| `Esc` | Cerrar panel, modal o buscador |
| `Enter` | Enviar mensaje / abrir resultado |
| `Shift+Enter` | Nueva línea en el chat |

## Notas

- El dashboard no ejecuta acciones destructivas. Los botones de reconocimiento de alertas son estado local del navegador.
- El modo demo responde con reglas sobre el contexto real de la flota simulada; no llama a ninguna API externa.
- Si un proveedor falla, Hermes muestra el error y ofrece abrir los ajustes en lugar de fallar en silencio.

## Limitaciones conocidas

- **Datos simulados:** Overview, Clústeres, Workloads y Alertas leen de `lib/mock.ts`; solo `/connections` usa información real (metadatos del kubeconfig).
- **Sin autenticación:** no hay login ni aislamiento por usuario. Si introduces una API key en el navegador, se guarda en `localStorage`.
- **SSRF potencial en Hermes:** `/api/hermes` hace `fetch` a la `baseUrl` que envía el cliente; en una instancia pública conviene una allowlist.
- **Sin tests automatizados:** el CI solo ejecuta `typecheck` y `build`.

## Licencia

[MIT](LICENSE) © 2026 xmasmm

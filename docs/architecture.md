# Arquitectura del proyecto — PetCare Landing Page

## 1. Estructura de carpetas

Adaptada a la organización existente del repositorio (App Router en raíz, sin `src/`, alias `@/*` → raíz):

```text
analisis_dise-o_sistema_2026/
├── app/
│   ├── layout.tsx            # RootLayout: DM Sans (next/font), metadata "PetCare", lang="es"
│   ├── page.tsx              # SOLO composición: importa las 11 secciones en orden Figma
│   ├── (app)/                # Rutas de la aplicación autenticada (sin segmento en la URL)
│   │   ├── layout.tsx        # compone AppLayout (Aside + Navbar + main)
│   │   ├── dashboard/
│   │   │   └── page.tsx      # /dashboard: SOLO composición de los bloques del Dashboard
│   │   ├── my-pets/
│   │   │   └── page.tsx      # /my-pets: SOLO composición de los bloques de Mis Mascotas
│   │   ├── requests/
│   │   │   └── page.tsx      # /requests: historial de solicitudes con filtros en cliente
│   │   └── services/
│   │       └── page.tsx      # /services: SOLO composición del catálogo de servicios
│   ├── globals.css           # Tailwind v4: @import "tailwindcss" + @theme con tokens
│   ├── api-docs/
│   │   └── page.tsx          # /api-docs: Swagger UI para la especificación OpenAPI
│   └── favicon.ico
├── components/
│   ├── api-docs/
│   │   └── SwaggerApiExplorer.tsx # Cliente interactivo de Swagger UI
│   ├── ui/                   # Primitivas reutilizables del design system (desde el UI Kit)
│   │   ├── Button.tsx        # type: default|secondary|terciary|delete · state: default|focused|disabled|loading · showLeftIcon/showRightIcon/showText/label
│   │   ├── Badge.tsx         # type: success|pending|canceled|review|disabled (+ showIndicator)
│   │   ├── Tag.tsx           # state: default|selected (píldora de filtros)
│   │   ├── Avatar.tsx        # size: 64|48|40|32 · initials | pawIcon (mutuamente excluyentes)
│   │   ├── Input.tsx         # state: default|focused|error (+ variante textarea)
│   │   ├── Select.tsx        # estado closed/focused/open/disabled (dropdown en cliente)
│   │   ├── Checkbox.tsx      # checked|unchecked
│   │   ├── SectionHeading.tsx  # antetítulo + título + descripción (patrón repetido en 6 secciones)
│   │   ├── NavigationItem/
│   │   │   └── NavigationItem.tsx  # link de nav: active + hover/focus por CSS (estados reales)
│   │   ├── NavBar/
│   │   │   └── NavBar.tsx          # shell del nav: inicio + items + acciones (slots; fullWidth para la app)
│   │   ├── SearchBar/
│   │   │   └── SearchBar.tsx       # patrón Search Bar: icono 22 + etiqueta + valor (o campo con borde)
│   │   └── Aside/
│   │       └── Aside.tsx           # contenedor estructural de navegación lateral
│   ├── layout/               # Shells de aplicación (estructura global; no son secciones)
│   │   └── AppLayout/
│   │       └── AppLayout.tsx       # app autenticada: Aside + NavBar superior + <main>{children}
│   ├── dashboard/            # Bloques de contenido del Dashboard (app autenticada)
│   │   ├── DashboardHeader/        # bienvenida (eyebrow + H1 + descripción)
│   │   ├── DashboardHero/          # banner: mensaje + foto + CTA + sello de confianza
│   │   ├── DashboardStats/         # 3 cards KPI
│   │   ├── UpcomingAppointment/    # próxima cita
│   │   ├── MyPets/                 # lista de mascotas + consejo
│   │   ├── RecommendedServices/    # cuadrícula de servicios
│   │   ├── WeeklyTip/              # consejo de la semana
│   │   └── DashboardSectionHeader/ # encabezado compartido de las tarjetas
│   ├── my-pets/              # Bloques de contenido de Mis Mascotas (app autenticada)
│   │   ├── MyPetsView/             # límite cliente: colección local, modal y visibilidad de bloques
│   │   ├── MyPetsHeader/           # H1, descripción y CTA "Agregar Mascota"
│   │   ├── MyPetsStats/            # 3 cards KPI (mascotas, solicitudes, próxima cita)
│   │   ├── PetList/                # encabezado con contador y estado vacío
│   │   ├── EmptyPetsState/         # ilustración `dog_cat.svg` + mensaje + CTA
│   │   ├── PetCard/                # foto, badge de tipo, estado, datos y acciones
│   │   ├── UpcomingRequest/        # próxima solicitud con fecha y enlace
│   │   ├── AddPetModal/            # modal "Registrar Nueva Mascota" (formulario + dropzone)
│   │   └── PetWellbeingCard/       # consejo de bienestar
│   ├── request-service/      # Bloques de Solicitar Servicio (`/services/request`)
│   │   ├── RequestServiceView/     # formulario + resumen; mascota local y envío persistido
│   │   ├── ServiceRequestForm/     # campos, selector de mascota y servicio
│   │   ├── ServiceRequestSummary/  # resumen, precio y botón de envío
│   │   ├── RequestServiceEmpty/    # estado sin mascotas + CTA a `/my-pets`
│   │   ├── RequestServiceHeader/   # encabezado de la ruta
│   │   └── RequestNextSteps/       # bloque "¿Qué pasa después?"
│   ├── requests/             # Bloques del historial (`/requests`) y del detalle (`/requests/[id]`)
│   │   ├── RequestHistoryHeader/   # H1 y descripción
│   │   ├── RequestsView/           # carga real, relaciones, KPIs y estados
│   │   ├── RequestStats/           # 3 KPI calculados con solicitudes reales
│   │   ├── RequestHistoryCard/     # estado y filtrado en cliente
│   │   ├── RequestFilters/         # búsqueda + estado + fecha (controlados)
│   │   ├── RequestHistoryTable/    # tabla + estados vacíos; chevron enlaza al detalle
│   │   ├── RequestStatus/          # badge del estado real del modelo
│   │   ├── RequestPagination/       # resumen y controles
│   │   ├── RequestDetailBack/      # enlace de vuelta al historial
│   │   ├── RequestDetailView/      # carga del detalle, relaciones y estados
│   │   ├── RequestDetailSummary/   # franja primary + ficha de la solicitud
│   │   ├── RequestDetailNotes/     # notas con estado vacío explícito
│   │   ├── RequestDetailRecord/    # identificador y fechas del servidor
│   │   └── RequestDetailActions/   # acciones PATCH: estado, fecha/hora y notas
│   ├── services/             # Bloques del catálogo de servicios (app autenticada)
│   │   ├── ServicesHeader/         # eyebrow + H1 + descripción + bloque de confianza
│   │   ├── ServiceCategories/      # tabs de categoría (filtran el catálogo)
│   │   ├── ServicesFilters/        # sidebar de filtros combinados (categoría, precio, disponibilidad, ubicación, calificación)
│   │   ├── ServicesToolbar/        # contador dinámico + búsqueda activa + ordenamiento
│   │   ├── ServiceCard/            # card de servicio (imagen, badge, favorito, datos, precio, CTA)
│   │   ├── ServicesGrid/           # grid de cards + estado vacío
│   │   ├── ServicesEmpty/          # estado vacío con "Limpiar filtros"
│   │   ├── ServicesPagination/     # paginación funcional del resultado filtrado
│   │   ├── ServicesInfo/           # información inferior (confianza + nota de precios)
│   │   └── ServicesExplorer/       # estado y composición cliente de toda la página
│   ├── landing/              # Una sección del Home Page por archivo (orden de Figma)
│   │   ├── Navbar.tsx
│   │   ├── HeroSection.tsx
│   │   ├── QuickSearchSection.tsx
│   │   ├── CategoriesSection.tsx
│   │   ├── ReasonsSection.tsx
│   │   ├── ServicesSection.tsx
│   │   ├── AboutSection.tsx
│   │   ├── HowItWorksSection.tsx
│   │   ├── TestimonialsSection.tsx
│   │   ├── ContactSection.tsx
│   │   └── FooterSection.tsx
│   └── icons/                # Iconos SVG descargados de Figma (heart.tsx, map-pin.tsx, …)
├── public/
│   ├── openapi.json          # Especificación OpenAPI servida en /openapi.json
│   ├── illustrations/hero/   # SVGs que componen la ilustración del Hero (atmosphere, woman, man, …)
│   └── images/               # Raster: fotos de servicios, "Sobre Nosotros" y mascotas (`pets/`)
├── data/
│   └── services.json         # LEGACY: catálogo local de la fase estática (sin consumidores; `/services` usa `GET /api/services`)
├── lib/
│   ├── cn.ts                 # unión de clases Tailwind
│   ├── pets.ts               # modelo `Pet` del cliente + formateadores de edad/registro
│   ├── http-client.ts        # instancia Axios compartida para las APIs propias del navegador
│   ├── pets-api.ts           # cliente de `/api/pets` (listar, crear, editar, eliminar)
│   ├── use-pets.ts           # hook `usePets` (carga de mascotas desde la API)
│   ├── cloudinary.ts         # Configuración server-only de Cloudinary (`CLOUDINARY_URL`) y firma de uploads
│   ├── pet-image-upload.ts   # Cliente de upload de fotos de mascota (validación + firma + Cloudinary)
│   ├── request-service.ts    # tipos y formateadores del formulario de solicitud
│   ├── request-history.ts    # fila, estados y filtros del historial de solicitudes
│   ├── service-requests-api.ts # cliente del catálogo de ofertas/servicios/proveedores, solicitudes y PATCH (`/services`, `/services/request`, `/requests`)
│   ├── storage/
│   │   └── service-requests.ts # CRUD heredado de solicitudes en `localStorage` (sin uso en creación)
│   └── services.ts           # LEGACY: catálogo local + filtros de la fase estática (sin consumidores tras la migración a MongoDB)
├── docs/                     # Documentación técnica (fuente canónica)
│   ├── design-system.md
│   ├── figma-reference.md
│   ├── responsive.md
│   ├── landing-page.md
│   └── architecture.md
├── AGENTS.md                 # Reglas para agentes
├── PROMPT_LANDING.MD         # Enunciado original de la tarea (no modificar)
├── next.config.ts            # No modificar sin razón técnica
├── tsconfig.json             # Alias @/* (ya configurado)
└── eslint.config.mjs
```

### Reglas de la estructura

1. `app/page.tsx` **solo** importa y ordena secciones — prohibido markup de sección en él.
2. Cada sección vive en su propio `.tsx` dentro de `components/landing/`.
3. Las primitivas reutilizables se importan desde `components/ui/` (o `components/icons/`). Si una sección necesita un sub-componente específico no reutilizable, puede ir en `components/landing/<seccion>/` (subcarpeta) — evaluar antes si corresponde a `ui/`.
4. Separación estricta sección/primitiva: si un elemento se usa en 2+ secciones → `ui/`; si solo en una → puede ser local de la sección.
5. Los componentes **nuevos** de `ui/` usan una carpeta por componente (`ui/<Nombre>/<Nombre>.tsx`); los primitivos previos (`Button`, `Input`, `Tag`…) permanecen como archivos planos en `ui/`.
5. Los iconos SVG de Figma se guardan en `components/icons/` como componentes React tipados que conservan el `width`/`height` original (permite tree-shaking y className para color/tamaño). Los SVGs que componen la **ilustración del Hero no son iconos**: se guardan como archivos estáticos en `public/illustrations/hero/` y se referencian como imágenes (posicionamiento absoluto según el diseño).

## 2. Convenciones de código

- **Lenguaje**: TypeScript strict. Props tipadas con tipos/interfaces exportados. Sin `any` innecesario.
- **Componentes**: function components con `export default`. Nombre de archivo = nombre del componente (PascalCase).
- **Importaciones**: siempre con alias `@/` (p. ej. `import Button from "@/components/ui/Button"`).
- **Estilos**: Tailwind v4 **solo con clases utilitarias + tokens de `@theme`** (p. ej. `bg-primary-500`, `text-secondary`, `shadow-card`). Nada de `styled-components`, CSS modules ni estilos inline (salvo posicionamiento absoluto de la ilustración del hero si es indispensable).
- **Tokens**: definidos una única vez en `app/globals.css` (`@theme`), con los nombres de `docs/design-system.md` §2–4. Clases arbitrarias tipo `bg-[#...]` prohibidas en componentes (usar el token; si falta un token, añadirlo a `@theme` y documentarlo).
- **Modo claro único**: eliminar el `prefers-color-scheme: dark` heredado del template en `globals.css`.
- **Next.js 16**: leer `node_modules/next/dist/docs/` antes de tocar APIs del framework (ver AGENTS.md). Usar helpers globales `LayoutProps`/`PageProps`. Imágenes raster con `next/image` (con `width`/`height` o `fill` según contexto).
- **Server Components por defecto**; marcar `"use client"` únicamente donde haya estado/interactividad (QuickSearch, ContactSection, ServicesSection favoritos, Navbar estados) — mantener las secciones estáticas como Server Components.

## 3. Contratos de componentes `ui/`

| Componente | Props mínimas | Comportamiento |
|---|---|---|
| `Button` | `type`, `label`, `state?`, `showLeftIcon?`, `showRightIcon?`, `showText?`, `className?`, `onClick?`, `href?` | Render `<a>` si `href`, si no `<button>`. Estados visuales del kit (disabled deshabilita, loading muestra spinner). |
| `Badge` | `type`, `showIndicator?`, `children`, `className?` | Estático; `showIndicator` añade el punto decorativo (`aria-hidden`) con el color del estado |
| `Tag` | `selected`, `children`, `onClick?` | Botón toggleable, selección única dentro del grupo (gestionada por la sección) |
| `Avatar` | `size`, `initials?`, `pawIcon?` | `initials` y `pawIcon` mutuamente excluyentes (regla oficial del kit) |
| `Input` | `label`, `placeholder?`, `value?`, `error?`, `onChange?`, `textarea?` | Label + control + mensaje de error (estado `Error` del kit) |
| `Select` | `label`, `options: readonly (string \| { value: string; label: string })[]`, `value?`, `onChange?` | Dropdown custom con estados Closed/Open/Focused del kit; `string[]` sigue usando el texto como valor |
| `Checkbox` | `checked`, `onChange`, `children` | Casilla 17×17 + etiqueta |
| `SectionHeading` | `eyebrow`, `title`, `description?`, `align?: "left"|"center"` | Patrones tipográficos del design-system |
| `NavigationItem` | `label`, `href`, `active?`, `icon?`, `trailing?`, `tone?: "surface"|"on-primary"`, `className?`, `onClick?` | Link (`next/link`). `active` = estado de navegación actual (Bold + indicador); `Hovered`/`Focused` se resuelven con `:hover` / `:focus-visible`. `tone` elige la superficie: navbar claro (`surface`) o Aside oscuro (`on-primary`, fila con icono y barra vertical) |
| `NavBar` | `start`, `children?` (`<li>`), `navLabel?`, `navClassName?`, `actions?`, `fullWidth?`, `className?` | Shell estructural del nav (alto 96). Contenedor de página del Landing por defecto; `fullWidth` lo expande a todo el ancho para el Navbar de la app interna. El consumidor decide el contenido y la visibilidad responsive de cada slot |
| `SearchBar` | `icon`, `label?`, `field?`, `className?` + props nativas del `<input>` (incl. `ref`) | Icono 22 + etiqueta Bold 13 + valor Regular 14. Con `field`: campo compacto de 40px con borde y sin etiqueta visible (Navbar de la app) |
| `Aside` | `label?`, `children`, `className?` | Contenedor `<aside>` en columna. Sin estilos visuales propios: la especificación del node `130:977` está pendiente de verificar |
| `Modal` | `children`, `className?` | Overlay fijo de pantalla completa (`--color-overlay` + `backdrop-blur-lg`) con `children` centrado y libre. Sin estado, portal, focus trap, Escape ni animaciones |

### Contratos de layout (`components/layout/`)

| Componente | Props mínimas | Comportamiento |
|---|---|---|
### Bloques del Dashboard (`components/dashboard/`)

| Componente | Props | Comportamiento |
|---|---|---|
| `DashboardHeader` | `name` | Bienvenida con el nombre del usuario autenticado (eyebrow + `<h1>` + descripción) |
| `DashboardHero` | — | Banner primario con badge, título, descripción, CTA y foto (`next/image`) + sello de confianza |
| `DashboardStats` | — | Client Component: tres cards KPI (icono, número, etiqueta, chevron); «Mascotas registradas» usa el conteo real de `usePets` y las métricas sin fuente de verdad muestran «—» |
| `UpcomingAppointment` | — | Encabezado AGENDA y estado vacío («Aún no tienes citas programadas»); la agenda todavía no existe en la base de datos |
| `MyPets` | — | Client Component: encabezado FAMILIA, mascotas del usuario desde `usePets`, carga / error con reintento / estado vacío, enlace a `/my-pets` y `WeeklyTip`; sin CRUD |
| `RecommendedServices` | — | Encabezado PARA ELLOS y cuadrícula 2→1 de servicios |
| `WeeklyTip` | — | Bloque destacado en `--color-accent-soft` |
| `DashboardSectionHeader` | `eyebrow`, `title`, `action?` | Encabezado reutilizable de las tarjetas (Bold 12 uppercase + Bold 22 + acción) |

`DashboardHeader`, `DashboardHero`, `UpcomingAppointment`, `RecommendedServices`, `WeeklyTip` y `DashboardSectionHeader` son Server Components. `DashboardStats` y `MyPets` son Client Components que leen `/api/pets` con `usePets` (la sesión HTTP-only identifica al propietario). La página obtiene el usuario con `getCurrentUser()` —compartido con el layout privado mediante `cache()`— y solo pasa su nombre al saludo; no hay otra fuente de identidad. `RecommendedServices` sigue siendo un catálogo de referencia porque el dashboard aún no consume `GET /api/services` (la lectura del catálogo real vive en `/services`), y las citas y solicitudes activas no se muestran con datos inventados.

| `AppLayout` | `user: PublicUser`, `children?` | Shell de la app autenticada: `Aside` oscuro de 256px (`md`+, sticky a toda altura), `NavBar` superior a la derecha y `<main>` con el contenido de la ruta. Recibe el usuario autenticado desde `app/(app)/layout.tsx` y lo muestra en el bloque de perfil (avatar, nombre y rol) y en el `NavBar`; el perfil abre un menú con el correo y «Cerrar sesión». En mobile el Aside se oculta (sin drawer definido todavía). El item activo se deriva de `usePathname()` según el `href` de cada ruta |

### Bloques de Mis Mascotas (`components/my-pets/`)

| Componente | Props | Comportamiento |
|---|---|---|
| `MyPetsView` | — | Client Component: límite de composición de la página. Carga las mascotas con `usePets` (`GET /api/pets`), mantiene una única instancia de `AddPetModal` para crear/editar, conecta eliminar con `DELETE /api/pets/[id]` y decide qué bloques se muestran (`pets.length > 0`). Gestiona carga inicial, error de carga, error de eliminación y el `deleting` de cada tarjeta |
| `MyPetsHeader` | `onAddPet` | `<h1>` "Mis Mascotas", descripción y CTA "Agregar Mascota" que abre el modal compartido |
| `AddPetModal` | `open`, `onClose`, `pet?`, `onSaved` | Formulario "Registrar Nueva Mascota" / "Editar Mascota" dentro del `Modal` del kit: nombre, especie (Canino/Felino/Otra, alineada con `PET_SPECIES`), raza dependiente de la especie, edad y peso. La edad se envía como `birthDate`. Valida en cliente, evita doble envío, cierra con X/Cancelar/Escape (limpiando el formulario) y llama a `POST /api/pets` o `PATCH /api/pets/[id]`; `onSaved` refresca la lista. El bloque de fotografía permite elegir JPG/PNG/WebP (máx. 5 MB), muestra un preview con object URL y, al guardar, sube la imagen a Cloudinary y envía su `secure_url` como `photoUrl`; al editar sin elegir imagen no se envía `photoUrl` y se conserva la actual |
| `MyPetsStats` | `petCount` | Tres cards KPI: total de mascotas dinámico, solicitudes activas y próxima cita (datos de referencia). Solo se renderiza cuando hay mascotas |
| `PetList` | `pets`, `onAddPet`, `onEditPet`, `onDeletePet` | Encabezado con contador real y `EmptyPetsState` o cuadrícula 1 / 2 / 3 columnas de `PetCard` |
| `EmptyPetsState` | `onAddPet` | Estado vacío centrado con `dog_cat.svg` decorativo, título, descripción y CTA "Agregar mi primera mascota" que abre el modal compartido |
| `PetCard` | `pet: Pet`, `onEdit?`, `onDelete?`, `deleting?` | Foto (`photoUrl` con `next/image`), `Badge` de especie, estado activo, raza/edad derivada de `birthDate`, fecha de registro (`createdAt`) y acciones Editar/Eliminar conectadas a la API. `deleting` bloquea las acciones de la tarjeta mientras el soft delete está en curso |
| `UpcomingRequest` | — | Próxima solicitud con fecha, estado y enlace "Ver solicitud" (dato de referencia; pendiente de leer `serviceRequests`) |
| `PetWellbeingCard` | — | Bloque destacado en `--color-chip` con consejo de bienestar |

Solo `MyPetsView`, `MyPetsHeader`, `EmptyPetsState`, `PetList`, `PetCard` y `AddPetModal` son Client Components: la interactividad y las peticiones a la API viven en el navegador. La página sigue siendo un Server Component que solo compone `MyPetsView` y declara `metadata`. Los datos de mascotas provienen exclusivamente de `/api/pets` (MongoDB, `ownerId` desde la sesión HTTP-only) mediante `lib/pets-api.ts` y `lib/use-pets.ts`; no se usa `localStorage` para mascotas. Con la lista vacía se ocultan las KPI, la próxima solicitud y el bloque de bienestar, y se muestra el estado vacío; la carga inicial y el error de carga tienen estados propios. La eliminación es lógica: el servidor marca `active: false` y `deletedAt`.

### Bloques de Solicitar Servicio (`/services/request`)

| Componente | Props | Comportamiento |
|---|---|---|
| `RequestServiceHeader` | — | Antetítulo, `<h1>` y descripción de la ruta |
| `RequestServiceView` | — | Client Component: carga mascotas (`usePets`), servicios (`GET /api/services`) y proveedores (`GET /api/providers?serviceId=`); identifica cada selección por `id`, valida fecha/hora, combina ambas en `scheduledAt` y crea la solicitud con `POST /api/service-requests` mediante `lib/service-requests-api.ts`. Preselecciona por URL `?serviceId=&providerId=` cuando ambos son ObjectIds presentes en los catálogos activos (el proveedor, además, debe estar en la lista del servicio; si no, se ignora en silencio y aplica la auto-selección de proveedor único). Conserva el ID de la solicitud creada y muestra `RequestServiceEmpty` cuando no hay mascotas |
| `ServiceRequestForm` | `status`, `values`, `errors`, `petOptions`, `serviceOptions`, `providerOptions`, `selectedPet`, `selectedService`, estados de carga/error y reintentos, `onChange` | Campos de mascota, servicio, proveedor, fecha, hora y notas; selectores por ID con estados de carga, error y sin proveedores; ficha de la mascota con foto o chip de pata |
| `ServiceRequestSummary` | `status`, `pet?`, `service?`, `provider?`, `dateTimeLabel`, `submitDisabled`, `createdRequestId?` | Resumen con nombre, duración y precio del servicio y nombre/ciudad/dirección/rating del proveedor; botón `submit` con estados loading/enviado y enlace a `/requests` tras el éxito |
| `RequestServiceEmpty` | — | Estado sin mascotas con `dog_cat.svg` y `Button href="/my-pets"`; no inventa datos |
| `RequestNextSteps` | — | Bloque informativo "¿Qué pasa después?" |

La página es un Server Component que compone el encabezado y envuelve `RequestServiceView` en `Suspense` (requerido por `useSearchParams`). El formulario consume exclusivamente APIs reales: `GET /api/services`, `GET /api/providers?serviceId=...`, `GET /api/pets` y `POST /api/service-requests`. La UI solo envía `petId`, `serviceId`, `providerId`, `scheduledAt` y `notes`; nunca `userId`, `status`, `_id` ni fechas administradas por el servidor.

Preselección por URL: el CTA del detalle navega a `/services/request?serviceId=<ObjectId>&providerId=<ObjectId>` con las decisiones ya tomadas. Ambos parámetros son solo el estado inicial de la UI —nunca autorización ni persistencia—: se aplican únicamente si son ObjectIds presentes en los catálogos activos cargados y el usuario aún no eligió (`?providerId=` exige además pertenecer a la lista de proveedores del servicio, lo que verifica la relación activa). Cambiar el servicio limpia el proveedor, recarga su lista y auto-selecciona solo cuando hay un proveedor único; sin parámetros la ruta sigue funcionando como entrada directa con selección manual, y los parámetros inválidos se descartan en silencio. El POST siempre envía los IDs del estado ya validado y el backend revalida usuario, mascota, servicio, proveedor y relación.

El historial de `/requests` consume `GET /api/service-requests` y resuelve sus referencias con los mismos catálogos y `usePets()`; el detalle `/requests/[id]` consume `GET /api/service-requests/[id]` y reutiliza las mismas fuentes.

### Persistencia local (`lib/storage/`)

| Módulo | Clave | Operaciones |
|---|---|---|
| `lib/storage/service-requests.ts` | `petcare.serviceRequests.v1` | `getServiceRequests`, `saveServiceRequests`, `addServiceRequest`, `updateServiceRequestStatus`, `deleteServiceRequest`; emite `petcare:service-requests-changed` |

Las mascotas ya no se guardan en `localStorage`: `lib/pets-api.ts` consume `/api/pets` (la cookie HTTP-only identifica al propietario) y `lib/use-pets.ts` expone `usePets()` con `{ pets, loading, error, reload }`. `loading` cubre solo la carga inicial y `reload` refresca la lista después de cada mutación. La creación de solicitudes dejó de usar `localStorage`: ahora se realiza contra `POST /api/service-requests` y el estado vive en MongoDB. `lib/storage/service-requests.ts` se conserva por compatibilidad, pero ya no tiene consumidores en la creación.

### Bloques del Historial de Solicitudes (`/requests`)

| Componente | Props | Comportamiento |
|---|---|---|
| `RequestHistoryHeader` | — | `<h1>` y descripción de la ruta |
| `RequestsView` | — | Client Component: carga `GET /api/service-requests`, `GET /api/services`, `GET /api/providers?serviceId=` por cada servicio referenciado y `usePets()`; resuelve `petId`/`serviceId`/`providerId` a nombres, ordena por fecha, calcula los KPIs y muestra carga o error con reintento |
| `RequestStats` | `total`, `pending`, `confirmed` | Tres KPI calculados exclusivamente con las solicitudes reales cargadas |
| `RequestHistoryCard` | `requests` | Client Component: mantiene búsqueda/estado/fecha, filtra con `filterRequests` y pasa el resultado a la tabla y la paginación |
| `RequestFilters` | `filters`, `onSearchChange`, `onStatusChange`, `onDateChange` | Fila controlada de búsqueda + `Select` de estado + `Select` de fecha; los estados usan los valores reales del modelo |
| `RequestHistoryTable` | `requests`, `hasAnyRequests` | Tabla con scroll horizontal interno; distingue el vacío real (CTA a `/services/request`) del vacío por filtros; el chevron de cada fila enlaza a `/requests/[id]` con el `id` real |
| `RequestPagination` | `total` | Resumen dinámico (`Mostrando 1–N de N` o `Sin solicitudes para mostrar`) y controles preparados para paginación real |

`lib/request-history.ts` define `RequestHistoryRow`, las etiquetas de los estados reales (`pending`, `confirmed`, `completed`, `cancelled`), las opciones de filtro y `filterRequests`: búsqueda insensible a mayúsculas por servicio, mascota, proveedor o id; estado por valor del modelo; y fecha por mes natural (actual o anterior) usando `isoDate`. El filtrado es 100 % cliente y no altera las solicitudes. Las relaciones ausentes del catálogo activo muestran un texto de respaldo ("Servicio no disponible", etc.) en lugar de inventar datos. `components/requests/data.ts` queda como dataset de referencia heredado, sin consumidores en la pantalla.

### Detalle de una solicitud (`/requests/[id]`)

Server Component de composición (`app/(app)/requests/[id]/page.tsx`): enlace de vuelta al historial + `Suspense` (los `params` son dinámicos con Cache Components) que resuelve el segmento y delega en `RequestDetailView`. La URL usa el `id` real de MongoDB.

| Componente | Props | Comportamiento |
|---|---|---|
| `RequestDetailBack` | — | Enlace "Volver a mis solicitudes" (`/requests`), siempre visible |
| `RequestDetailView` | `id` | Client Component: carga `GET /api/service-requests/[id]` con la sesión HTTP-only y resuelve `petId`/`serviceId`/`providerId` con `usePets()`, `GET /api/services` y `GET /api/providers?serviceId=`. Estados: carga, error con reintento, no encontrada (`400`/`404`, sin revelar datos de otras cuentas) y éxito. Aplica cada respuesta del PATCH y refresca el detalle en silencio cuando una mutación choca con el estado real (`400`/`409`) |
| `RequestDetailSummary` | `request`, `pet?`, `service?`, `provider?` | Card con franja primary (nombre del servicio o "Servicio no disponible") y ficha con mascota, proveedor y fecha/hora (`Sin fecha` sin `scheduledAt`) |
| `RequestDetailNotes` | `notes?` | Notas de la solicitud con estado vacío explícito ("No se registraron notas…") |
| `RequestDetailRecord` | `id`, `createdAt`, `updatedAt` | Identificador público y fechas administradas por el servidor, formateadas en local |
| `RequestDetailActions` | `request`, `onUpdated`, `onRefreshRequest`, `onMissing` | Client Component: acciones del propietario contra `PATCH /api/service-requests/[id]` (`lib/service-requests-api.ts#updateServiceRequest`). `pending`: confirmar, cancelar (confirmación en el `Modal` del kit), editar fecha/hora (`Input` nativos + `toScheduledAtISO`) y notas. `confirmed`: completar, cancelar y editar notas (sin fecha). `completed`/`cancelled`: solo la constatación del estado final, sin acciones. Una sola operación en curso por solicitud (`loading` en el botón activo, resto deshabilitado); errores 400/401/404/409/500/red mostrados tal cual, con recarga del detalle en 400/409 |

Los estados usan exclusivamente `pending`/`confirmed`/`completed`/`cancelled` (badge `RequestStatus`); nunca `approved`/`canceled`. Las relaciones ausentes del catálogo activo muestran "Mascota/Servicio/Proveedor no disponible".

### Bloques de Servicios (`/services`)

| Componente | Props | Comportamiento |
|---|---|---|
| `ServicesHeader` | — | `<h1>` de la ruta, antetítulo, descripción y bloque de confianza |
| `ServiceCategories` | `categories`, `value`, `onChange` | Tabs de categoría (`Tag`) derivados del catálogo cargado (orden de referencia del seed + categorías extra ordenadas); en mobile/tablet se desplazan horizontalmente |
| `ServicesFilters` | `filters`, `totalCount`, `categoryCounts`, `priceBounds`, `onChange`, `onClear`, `onClose?`, `onApply?`, `className?` | Sidebar propio de Services (no es el Aside global); comunica cambios parciales del estado. Solo expone los filtros con correspondencia en el DTO real: categoría (con conteos) y precio (campos + slider, ocultos si el catálogo no declara precios). Los filtros legacy sin campo en el DTO (disponibilidad, ubicación, distancia, calificación) se retiraron en la migración. `onClose`/`onApply` añaden el cierre y el botón "Aplicar filtros" que solo se pintan por debajo de `xl` |
| `ServicesToolbar` | `resultCount`, `sort`, `onSortChange`, `query`, `onClearQuery` | Contador dinámico (`aria-live`), término de búsqueda activo y `Select` de orden (Recomendados / Precio asc / Precio desc / Mejor calificación — la del proveedor de la oferta) |
| `ServiceCard` | `offering`, `favorite`, `onToggleFavorite` | Card de una oferta (`id` = relación `providerServices`): `next/image` con `imageUrl` del servicio (chip de pata si falta), `Badge` de categoría, favorito por oferta, proveedor de ESA relación (nombre comercial enlazado a `/providers/<providerId>`, el `_id` real), ciudad, calificación + reseñas y duración del `service`. Precio del servicio ("Precio no disponible" si no lo declara). CTA "Ver Detalles" a `/services/<serviceId>?providerId=<providerId>`, que transporta la oferta completa |
| `ServicesGrid` | `offerings`, `favorites`, `onToggleFavorite`, `onClearFilters` | 1 columna → 2 (`sm`) → 3 (`2xl`); delega el estado vacío en `ServicesEmpty` |
| `ServicesEmpty` | `onClear` | Mensaje de "sin resultados" + "Limpiar filtros" |
| `ServicesPagination` | `page`, `totalItems`, `onPageChange` | Calcula páginas desde `totalItems`, resumen "Mostrando X–Y de Z" y botones con `aria-current` |
| `ServicesInfo` | — | Franja informativa inferior (proveedores verificados + nota de precios) |
| `ServicesExplorer` | — | Client Component: carga el catálogo de ofertas con `fetchServiceOfferings()` (`GET /api/service-offerings`, `lib/service-requests-api.ts`) con estados de carga y error con reintento, y mantiene el estado de filtros, orden, página y favoritos; compone categorías + grid y resuelve `?q=`. La búsqueda compara el nombre del servicio y el del proveedor de la oferta; el filtrado y el orden viven en `components/services/catalog.ts`. Por debajo de `xl` los filtros se abren como hoja inferior (overlay, deslizamiento, foco, Escape y bloqueo de scroll); el botón de apertura muestra el número de filtros activos y va acompañado de "Limpiar filtros" |

### Bloques del detalle de servicio (`/services/[serviceId]?providerId=`)

| Componente | Props | Comportamiento |
|---|---|---|
| `ServiceBreadcrumb` | `serviceTitle` | Ruta Inicio › Servicios › servicio actual (`aria-current="page"` en el último elemento) |
| `ServiceGallery` | `service` | Client Component: galería cuya foto principal es la `imageUrl` real del catálogo (con referencias locales como respaldo, sin duplicar la principal); píldora "Cuidado de confianza" y favorito (`aria-pressed`) sobre la foto principal |
| `ServiceInfo` | `service`, `selectedProvider?`, `otherProviders` | Columna derecha (Server Component): antetítulo de categoría, `<h1>`, descripción, duración, proveedor de la oferta y flexibilidad. CTA "Solicitar Servicio" a `/services/request?serviceId=<ObjectId>&providerId=<ObjectId>` (deshabilitado sin oferta elegida). No hay selector: el proveedor llega por URL desde la card |
| `ServiceProviders` | `service`, `selectedProvider?`, `otherProviders` | Proveedores activos del servicio resueltos en el server: **0** → "Este servicio no tiene proveedores disponibles actualmente."; **oferta elegida** → `ServiceProviderCard` + los demás como enlaces secundarios ("También lo ofrecen"); **varios sin `?providerId`** → lista de enlaces (uno por oferta, `/services/<serviceId>?providerId=<providerId>`) sin elegir ninguno en silencio |
| `ServiceProviderCard` | `provider`, `title?` | Ficha del proveedor real (`businessName ?? name`, razón social, rating y ciudad · dirección opcionales) y enlace "Conocer al proveedor" a `/providers/<providerId>` (el `_id` real; sin slugs ni identificadores derivados del nombre) |
| `ServiceAvailability` | — | Bloque "Flexibilidad para ti" (horario se acuerda tras la solicitud) |
| `ServiceBenefits` | — | "Todo lo que necesita para estar bien": dos beneficios y nota previa a la visita (contenido de presentación, igual que en la fase estática) |
| `ServiceReview` | — | Reseña de referencia en formato cita con `Avatar` (el catálogo no expone reviews) |
| `ServiceFooter` | — | Línea legal + enlaces Privacidad / Términos de uso / Ayuda |

`Gallery` (`components/ui/`) admite `badge`/`action` opcionales para superponer contenido en la foto principal y muestra el contador `n/total`.

### Bloques del detalle del proveedor (`/providers/[providerId]`)

| Componente | Props | Comportamiento |
|---|---|---|
| `ProviderHeader` | — | Antetítulo, `<h1>` y descripción de la ruta |
| `ProviderOverview` | `provider` | Hero con `imageUrl`/chip de pata, nombre comercial (y razón social si difiere), rating + reseñas y ciudad solo si el DTO los declara; sin categoría, verificación, estadísticas ni valoraciones inventadas |
| `ProviderServices` | `providerId`, `services` | Card "Servicios ofrecidos" con el contador real; vacío explícito ("Este proveedor no tiene servicios activos por ahora.") sin rellenar con servicios ajenos |
| `ProviderServiceItem` | `service`, `providerId` | Fila con nombre, descripción, duración y precio reales; CTA "Solicitar" a `/services/request?serviceId=<serviceId>&providerId=<providerId>` con el par de IDs de la relación |
| `ProviderContact` | `provider` | Card "También estamos aquí" con teléfono/correo reales; se omite si el proveedor no declara ningún canal |
| `ProviderLocation` | `provider` | Card "Ven a conocernos" con dirección y ciudad reales y enlace "Cómo llegar" a `/providers/<providerId>/direccion`; se omite sin ubicación |

La ruta usa `[providerId]` = `_id` de MongoDB serializado (no hay slugs). `ProviderDetail` hace `await connection()`, valida el ID con el patrón de 24 hexadecimales, exige `findActiveProviderById()` (`active: true`), resuelve los servicios con `findActiveServicesByProviderId()` (relación `Provider ← ProviderService → Service` con las tres condiciones activas) y serializa con `toProviderResponse`/`toServiceResponse`. Un ID inválido, un proveedor inexistente o inactivo llaman a `notFound()`; no hay datos de ejemplo ni servicios que el proveedor no ofrezca.

### Bloques de Dirección del Proveedor (`/providers/[providerId]/direccion`)

| Componente | Props | Comportamiento |
|---|---|---|
| `ProviderAddressHeader` | — | `<h1>`, descripción y sello "Cerca de tu mascota" (dos columnas desde `md`) |
| `ProviderAddressCard` | `provider` | Identidad real (nombre comercial y razón social) y filas de contacto solo para los campos que existen en `Provider`: `address`, `city`, `phone`, `email`; sin categoría, verificación, lema ni horarios |
| `ProviderMap` | `provider` | Client Component: card "Aquí nos encontrarás" con `MapPreview`, ciudad y dirección reales, acción "Copiar" al portapapeles y "Ampliar mapa" que abre la vista grande en el `Modal` del kit (Escape y bloqueo de scroll como en `Gallery`); se omite sin dirección ni ciudad |
| `MapPreview` (`ui/`) | `label?`, `markerTitle?`, `markerMeta?`, `className?` | Maqueta estática de mapa en SVG: manzanas giradas, avenida diagonal, zona verde, rótulos de calles, escala y atribución; marcador naranja con rótulo del proveedor, estación de metro y controles visuales. Sin librerías, tiles ni API; el marcador queda centrado en mobile y desplazado desde `md` |

La página se resuelve en el servidor con `findActiveProviderById()` y el mismo `notFound()` que el detalle (ObjectId inválido, proveedor inexistente o inactivo); no valida contra slugs ni contra `components/providers/data.ts` (eliminado). Se llega a ella desde la card "Ven a conocernos" (`ProviderLocation`) del detalle del proveedor.

**Fuente de datos**: catálogo real de MongoDB como **ofertas `ProviderService`** enriquecidas. `/services` consume `GET /api/service-offerings` (`findActiveServiceOfferings()`: una entrada por relación activa, con su `Service` y su `Provider` activos; sin relaciones huérfanas) mediante `fetchServiceOfferings()` de `lib/service-requests-api.ts`; el `id` de cada oferta es el `_id` de la relación. El detalle resuelve server-side con `findActiveServiceById()` + `findActiveProvidersByServiceId()` (que exige la relación activa) y serializa con los DTO de las APIs (`toServiceResponse`/`toProviderResponse`). Un `serviceId` inválido/inexistente/inactivo o un `?providerId` sin relación activa responden 404; no hay fallback al catálogo legacy y la ruta es dinámica (sin `generateStaticParams`). La lógica de búsqueda/categoría/precio/orden de `/services` vive en `components/services/catalog.ts`.

**Flujo de datos**: `GET /api/service-offerings` → búsqueda (nombre del servicio o del proveedor) / categoría → precio del sidebar → ordenamiento → paginación → ServiceCard (oferta completa: proveedor, ciudad, calificación, reseñas) → `/services/<serviceId>?providerId=<providerId>` → CTA → `/services/request?serviceId=&providerId=`. La búsqueda del Navbar (`AppSearchForm`) navega a `/services?q=<término>`; al cambiar cualquier filtro, búsqueda u orden la página vuelve a 1 (se deriva de la clave de la combinación activa, sin efectos).

**Legacy**: `data/services.json` y `lib/services.ts` quedaron fuera del flujo de `/services`, `/services/[serviceId]`, `/services/request` y del flujo de proveedores (fase estática anterior). Se conservan sin consumidores para una limpieza posterior. `components/providers/data.ts` y los bloques que solo existían para consumirlo (`ProviderBookingCard`, `ProviderHours`, `ProviderVisitInfo`) se eliminaron al migrar `/providers/[providerId]` a MongoDB.

## 4. Interactividad requerida (frontend, sin backend)

Las mascotas usan la API autenticada (`/api/pets` → MongoDB). El resto de interacciones del catálogo público sigue resuelto en cliente; la creación de solicitudes usa `POST /api/service-requests`, el historial de `/requests` se alimenta de `GET /api/service-requests` y ninguno persiste en `localStorage`.

| Elemento | Interacción |
|---|---|
| Navbar links | Hover/focus (estados Navigation Item), indicador activo, scroll a anclas |
| QuickSearch | Selección única de Tag; 3 campos editables (servicio, ubicación, fecha); validación al "Buscar" |
| Categories cards | Hover clicable; click selecciona el Tag equivalente en QuickSearch |
| Services favoritos | Toggle corazón (estado normal ↔ guardado) |
| Catálogo de servicios | Ofertas activas de `GET /api/service-offerings` (relación `providerServices` con su servicio y su proveedor); búsqueda por nombre de servicio o proveedor, categoría, precio y orden (incl. calificación del proveedor) con estados de carga y error con reintento; la card transporta `serviceId + providerId` al detalle y el CTA del detalle al formulario |
| Mis Mascotas | Crear, editar y eliminar mascotas contra `/api/pets`; validación en cliente; carga y errores con estado propio; estado vacío sin datos de ejemplo; KPI y bloques inferiores solo con mascotas |
| Dashboard | Saludo con el nombre de la sesión, conteo de mascotas y lista de mascotas desde `/api/pets`; estados de carga, error con reintento y vacío |
| Solicitar Servicio | Mascotas, servicios y proveedores desde sus APIs reales; selección por IDs con preselección opcional por URL (`?serviceId=&providerId=`, validada contra los catálogos activos); validación de fecha/hora; `POST /api/service-requests` con estados de carga, error y éxito; estado sin mascotas con CTA |
| Historial de solicitudes | Solicitudes reales de `GET /api/service-requests`; carga, error con reintento y vacío; búsqueda y filtros de estado/fecha en cliente; resumen de paginación dinámico; chevron hacia el detalle |
| Detalle de solicitud | `GET /api/service-requests/[id]` con la sesión HTTP-only; carga, error con reintento y estado no encontrada (id inválido, inexistente o de otro usuario); relaciones resueltas con catálogos y mascotas; `PATCH /api/service-requests/[id]` para confirmar, completar, cancelar (con confirmación), editar fecha/hora (`pending`) y editar notas (`pending`/`confirmed`), con loading, bloqueo de doble envío y recarga del detalle en conflictos de estado |
| Contact form | Validación en cliente: nombre, email (formato), asunto (select), mensaje, checkbox obligatorio; estados Error de Input; botón Loading al enviar (simulado); feedback de éxito (patrón Alert Success) |
| Footer / enlaces | Hover; hrefs placeholder |

Estado compartido entre secciones (p. ej. categoría seleccionada desde Categories → QuickSearch): resolver con composición en `page.tsx` (estado en un cliente-component wrapper) o mantenerlo local por sección — decidir al implementar buscando la opción más simple.

## 5. Datos y contenido

- El copy de las secciones vive **dentro de cada componente de sección** (landing page estática de una sola página). Si un listado se repite o crece (categorías, servicios, testimonios), extraer a un array local tipado dentro del archivo de la sección (p. ej. `const SERVICES: Service[] = [...]`).
- No crear capa de datos adicional: el catálogo de `/services` lee las ofertas reales (`GET /api/service-offerings`, MongoDB) con `lib/service-requests-api.ts`, igual que el formulario de solicitudes.
- Las mascotas son datos del usuario y viven en MongoDB detrás de `/api/pets`: `lib/pets.ts` es el modelo `Pet` del cliente, `lib/pets-api.ts` el cliente HTTP y `lib/use-pets.ts` la única fuente reactiva. Las solicitudes se crean y consultan en MongoDB mediante `/api/service-requests`; no se usa `localStorage` como fuente de esas solicitudes. `data/pets.json` queda como semilla histórica sin uso.

## 6. Restricciones

- No instalar dependencias adicionales sin justificar necesidad. Las dependencias actuales y su función se documentan en §12.
- No modificar `next.config.ts`, `tsconfig.json`, `eslint.config.mjs` sin razón técnica documentada.
- No modificar el archivo de Figma (solo lectura).
- Fuentes: únicamente DM Sans vía `next/font/google` (reemplaza a Geist del template en `layout.tsx`).
- Eliminar assets del template no usados (`next.svg`, `vercel.svg`, etc.) solo cuando se confirme que no se usan.

## 7. Flujo de validación (por cambio visual)

1. `npm run dev` — sin errores de compilación ni de consola.
2. Verificar **1440 / 768 / 390** contra las capturas/frames de Figma (`docs/figma-reference.md` §6).
3. Verificar intermedios **1024 / 1280 / 1920**.
4. Comprobar: sin overflow horizontal (`document.documentElement.scrollWidth <= innerWidth`), componentes interactivos operativos, contraste y estados correctos.
5. `npm run lint` + `npm run build` sin errores.

## 8. Autenticación y rutas privadas

```text
Browser
   ↓  cookie HTTP-only `petcare_session`
getCurrentUser()
   ↓
app/(app)/layout.tsx
   ↓
AppLayout + páginas privadas
```

| Capa | Responsabilidad |
|---|---|
| `proxy.ts` | Redirección optimista por **presencia** de la cookie. No consulta MongoDB ni valida la sesión: si falta en una ruta privada → `/login`; si existe en `/login` o `/register` → `/dashboard` |
| `getCurrentUser()` | Validación real en Server Components: hashea el token, busca la sesión vigente y proyecta `PublicUser`. La usa `app/(app)/layout.tsx` |
| `requireUser()` | Validación real en Route Handlers; responde `401` de forma centralizada |

- `app/(app)/layout.tsx` es la frontera de seguridad del área privada: sin sesión válida redirige a `/login` antes de renderizar `children`.
- `app/login/page.tsx` y `app/register/page.tsx` redirigen a `/dashboard` si hay sesión válida.
- `?session=expired` marca el caso «cookie presente pero sesión inválida»: evita un bucle de redirecciones entre el proxy y el layout y permite al proxy eliminar la cookie muerta.
- La sesión no se duplica en `localStorage`, `sessionStorage` ni un estado global: la cookie HTTP-only es la fuente de verdad.
- Con `cacheComponents`, `getCurrentUser()` usa `connection()` y el área privada se marca con `instant = false`: la sesión bloquea el render antes de `children`, así que ninguna página privada se serializa sin usuario. Login y register resuelven su comprobación dentro de un `<Suspense>`.
- `useLoginForm` centraliza el estado relacionado del formulario con `useReducer`: correo, contraseña, opción `remember` y errores se actualizan mediante acciones tipadas.
- `components/auth/useAuthSubmission.tsx` expone `AuthSubmissionProvider` y `useAuthSubmission` para compartir el estado de envío (`loading`, `formError`) y las acciones para limpiar/mostrar errores entre Login y Register. El Provider se monta en `AuthLayout` alrededor del formulario.
- `submit` solo acepta los endpoints de autenticación tipados, envía JSON por `POST`, muestra el mensaje `error` de la API cuando está disponible y usa un fallback si la respuesta no trae un mensaje legible. Un `useRef` bloquea envíos duplicados; durante errores HTTP o de conexión libera el estado de carga, y ante éxito navega a `/dashboard` y refresca la ruta.
- El Context contiene estado transitorio de interfaz, no credenciales, usuario ni token. La sesión continúa viajando exclusivamente en la cookie HTTP-only que establece el servidor. `useAuthSubmission()` lanza un error claro si un consumidor se monta fuera de `AuthSubmissionProvider`.

## 9. Imágenes (Cloudinary y desarrollo local)

En producción, las fotos de mascotas viven en Cloudinary; MongoDB solo guarda la URL en `pets.photoUrl`. En desarrollo, si falta la configuración de Cloudinary, se guardan en `public/uploads/pets/` y Git ignora esos archivos. La subida se integra en `AddPetModal` y solo cubre mascotas (no proveedores, servicios ni galerías).

| Pieza | Responsabilidad |
|---|---|
| `lib/cloudinary.ts` | Capa server-only (`import "server-only"`). Lee `CLOUDINARY_URL`, configura el SDK una sola vez por proceso y calcula la firma de upload. Centraliza la carpeta `petcare/pets` |
| `app/api/uploads/signature/route.ts` | `POST`: exige sesión con `requireUser()` y devuelve `cloudName`, `apiKey`, `timestamp`, `signature` y `folder` (`no-store`). Si falta `CLOUDINARY_URL`, responde con `CLOUDINARY_NOT_CONFIGURED` |
| `app/api/uploads/local/route.ts` | `POST` disponible únicamente en desarrollo: exige sesión, valida tipo real y tamaño del archivo, y guarda la imagen en `public/uploads/pets/` |
| `lib/pet-image-validation.ts` | Reglas compartidas de tipo, tamaño máximo (5 MB) y validación de la firma binaria de JPG/PNG/WebP |
| `lib/pet-image-upload.ts` | Cliente del navegador: sube directo a Cloudinary cuando está configurado; si falta en desarrollo, usa `/api/uploads/local` |

**Flujo**: selector en `AddPetModal` → validación en cliente → `POST /api/uploads/signature` → upload firmado a Cloudinary o, solo en desarrollo sin credenciales, `POST /api/uploads/local` → `photoUrl` en `POST /api/pets` / `PATCH /api/pets/[id]` → MongoDB.

- **Preview**: URL temporal con `URL.createObjectURL`, revocada al reemplazar la imagen, al limpiar el formulario y al desmontar el modal. Nunca se guarda la imagen ni su Base64.
- **Crear**: si hay imagen se sube antes de crear; si no, se omite `photoUrl`. Si la subida falla, la mascota no se crea y el archivo queda listo para reintentar.
- **Editar**: se muestra la `photoUrl` actual; sin imagen nueva no se envía el campo (se conserva la existente); con imagen nueva se envía la nueva URL. Los assets anteriores no se eliminan en esta etapa.

- **Variable**: `CLOUDINARY_URL=cloudinary://API_KEY:API_SECRET@CLOUD_NAME` en `.env.local` para producción o para usar Cloudinary en desarrollo (ignorado por `.gitignore` mediante `.env*`). En desarrollo local es opcional; sin ella se usa almacenamiento en `public/uploads/pets/`. Es una variable de servidor: no existe `NEXT_PUBLIC_` equivalente y nunca se envía al navegador.
- **Credenciales**: el API Secret solo se usa en el servidor para firmar. Ni el secreto, ni `CLOUDINARY_URL`, ni la configuración completa del SDK se devuelven en JSON, se registran en logs o se incluyen en código versionado.
- **Almacenamiento local**: solo para desarrollo. Las imágenes se sirven desde el origen de la aplicación y la carpeta está excluida de Git. La ruta local responde 404 fuera de desarrollo.
- **Prohibido** en esta arquitectura: Base64, imágenes en MongoDB, imágenes en `localStorage` y cualquier credencial privada en el cliente.

## 10. API de catálogo de lectura

Estos endpoints de solo lectura están protegidos por la sesión HTTP-only (`requireUser()`); el cliente nunca envía ni elige un `userId`.

| Endpoint | Respuesta | Reglas |
|---|---|---|
| `GET /api/service-offerings` | `{ offerings: ServiceOfferingResponse[] }` | Catálogo de `/services`: una entrada por relación `providerServices` activa, resuelta con su `Service` y su `Provider` (ambos activos; las relaciones huérfanas no se devuelven). DTO: `id` (`_id` de la relación), `service` (el mismo DTO de `GET /api/services`) y `provider` (subconjunto: `id`, `name`, `businessName?`, `address?`, `city?`, `imageUrl?`, `rating?`, `reviewCount?`, sin contacto ni descripción). |
| `GET /api/services` | `{ services: ServiceResponse[] }` | Solo servicios con `active: true`. DTO: `id`, `name`, `description`, `category`, `imageUrl?`, `durationMinutes?`, `price?`. No expone `_id`, `active`, `createdAt` ni `updatedAt`. Lo consumen el formulario de solicitudes, el historial y el detalle de solicitudes; su contrato no representa ofertas y no se modificó. |
| `GET /api/providers?serviceId=<ObjectId>` | `{ providers: ProviderResponse[] }` | `serviceId` es obligatorio y debe ser un ObjectId válido (`400` si falta o es inválido). Solo devuelve proveedores activos relacionados mediante `providerServices.active` con un servicio activo. Un servicio válido sin proveedores responde `200` con `providers: []`. DTO: `id`, `name`, `businessName?`, `description`, `phone?`, `email?`, `address?`, `city?`, `imageUrl?`, `rating?`, `reviewCount?`; no expone campos internos. |

Los Route Handlers delegan la consulta en los repositorios existentes (`findActiveServiceOfferings()`, `findActiveServices()` y `findActiveProvidersByServiceId()`) y usan serialización explícita (`app/api/service-offerings/serialization.ts`, `app/api/services/serialization.ts` y `app/api/providers/serialization.ts`). No acceden directamente a MongoDB. Los consumen `/services` (ofertas del catálogo), `/services/[serviceId]` (detalle vía repositorios + DTO de las APIs), `/services/request` (preselección y selección manual), `/requests` y `/requests/[id]`, junto con `GET /api/pets` y `POST /api/service-requests`; `data/services.json` y `localStorage` quedaron fuera del flujo de creación.

## 11. Documentación interactiva de API (OpenAPI + Swagger)

- `public/openapi.json` es el contrato OpenAPI 3.1.0 de los Route Handlers existentes y se sirve en `/openapi.json`.
- `app/api-docs/page.tsx` muestra Swagger UI en `/api-docs`; `components/api-docs/SwaggerApiExplorer.tsx` contiene el cliente interactivo.
- Las rutas privadas se documentan con autenticación por cookie `petcare_session`. La cookie HTTP-only se obtiene al iniciar sesión o registrarse desde la misma instancia; Swagger UI no recibe ni expone el token como dato de aplicación.
- No existe un handler `PUT` en la API actual: las modificaciones parciales usan `PATCH`, y `DELETE /api/pets/{id}` realiza borrado lógico. Swagger refleja los métodos implementados, sin anunciar rutas inexistentes.
- Al cambiar o agregar un Route Handler, actualizar la especificación y mantener sus schemas, errores, seguridad y respuestas alineados con las validaciones y serializadores de `app/api/`.

## 12. Integración Front-End/Back-End y dependencias

La aplicación es un monolito Next.js: el frontend vive en `app/` y `components/`; el backend HTTP usa Route Handlers en `app/api/`. No requiere un servidor API separado. Las pantallas cliente usan los clientes Axios tipados de `lib/` o el flujo de autenticación; los Route Handlers validan la entrada y delegan persistencia en `lib/repositories/`.

| Flujo | Front-End / cliente | API y dependencias de servidor |
|---|---|---|
| Autenticación | `LoginForm` y `RegisterForm` → `useAuthSubmission` | `POST /api/auth/login`, `POST /api/auth/register` y `POST /api/auth/logout`; repositorio de usuarios/sesiones y MongoDB. `bcryptjs` verifica y genera hashes de contraseñas. La sesión se mantiene en cookie HTTP-only. |
| Mascotas | `MyPetsView`, `AddPetModal`, Dashboard → `lib/pets-api.ts` y `lib/use-pets.ts` | `GET/POST /api/pets`, `GET/PATCH/DELETE /api/pets/[id]`; repositorio de mascotas y MongoDB. `DELETE` es lógico. |
| Catálogo | `ServicesExplorer`, formulario e historial → `lib/service-requests-api.ts` | `GET /api/service-offerings`, `GET /api/services`, `GET /api/providers`; repositorios de ofertas, servicios y proveedores en MongoDB. |
| Solicitudes | `RequestServiceView`, `RequestsView`, `RequestDetailView` → `lib/service-requests-api.ts` | `GET/POST /api/service-requests`, `GET/PATCH /api/service-requests/[id]`; validación de referencias, propietario y transición de estado, con persistencia en MongoDB. El API devuelve el mismo DTO `ServiceRequest` en creación, lectura y actualización (`id`, no `_id`). |
| Fotos de mascotas | `AddPetModal` → `lib/pet-image-upload.ts` | `POST /api/uploads/signature` firma en servidor; el navegador carga la imagen directamente a Cloudinary. `cloudinary` y `CLOUDINARY_URL` solo se usan en servidor. |

### Dependencias instaladas

| Paquete | Uso |
|---|---|
| `next`, `react`, `react-dom` | App Router, Route Handlers y componentes React. |
| `axios` | Cliente HTTP en el navegador; `lib/http-client.ts` centraliza las peticiones a la API propia. La carga firmada a Cloudinary usa Axios directamente sin enviar credenciales del sitio a otro origen. |
| `mongodb` | Driver de MongoDB usado por la conexión y los repositorios del backend. |
| `bcryptjs` | Hash y verificación de contraseñas en autenticación. |
| `cloudinary` | Generación server-side de firmas para cargas de imágenes. |
| `tailwindcss`, `@tailwindcss/turbopack` | Tailwind CSS 4 y su integración de desarrollo con Turbopack. |
| `tailwind-merge` | Combinación de clases Tailwind en `lib/cn.ts`. |
| `swagger-ui-react`, `@types/swagger-ui-react` | Consola interactiva de OpenAPI en `/api-docs` y sus tipos TypeScript. |
| `typescript`, `eslint`, `eslint-config-next`, `@types/node`, `@types/react`, `@types/react-dom` | Tipado y validación de desarrollo. |

La configuración local debe proporcionar `MONGODB_URI` para persistencia y `CLOUDINARY_URL` para carga de imágenes; ambas son variables de servidor y no deben versionarse. Las APIs de mascotas, autenticación, catálogo, solicitudes y firma de subida usan Axios; el backend conserva sus Route Handlers y contratos HTTP existentes.

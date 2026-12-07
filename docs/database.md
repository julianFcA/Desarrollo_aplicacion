# Database — PetCare

## 1. Propósito

Este documento define la estructura de datos de PetCare y funciona como fuente de verdad para la implementación de MongoDB, las API de Next.js y los componentes que consumen información de la base de datos.

Cualquier cambio en los modelos, relaciones, campos o reglas de datos debe reflejarse primero en este documento antes de implementarse en el código.

---

## 2. Tecnología

- **Base de datos:** MongoDB
- **Proveedor:** MongoDB Atlas
- **Acceso:** MongoDB Node.js Driver
- **API:** Next.js Route Handlers
- **Identificador:** MongoDB `ObjectId`
- **Validación:** se utilizarán esquemas de validación para los datos recibidos por la API.

---

## 3. Entidades

PetCare utilizará siete entidades principales:

| Entidad | Colección | Propósito | Gestión |
|---|---|---|---|
| User | `users` | Usuarios propietarios de mascotas | Dinámica |
| Pet | `pets` | Mascotas registradas por los usuarios | Dinámica |
| Service | `services` | Servicios disponibles en PetCare | Seed |
| Provider | `providers` | Proveedores disponibles para los servicios | Seed |
| ProviderService | `providerServices` | Relación N:N entre proveedores y servicios | Seed |
| ServiceRequest | `serviceRequests` | Solicitudes de servicios realizadas por usuarios | Dinámica |
| Session | `sessions` | Sesiones de autenticación (solo el hash del token) | Dinámica |

### 3.1 Datos dinámicos

Las siguientes entidades serán creadas y modificadas mediante la aplicación:

- `User`
- `Session`
- `Pet`
- `ServiceRequest`

### 3.2 Datos predeterminados

Las siguientes entidades serán inicialmente cargadas mediante un script de seed:

- `Service`
- `Provider`
- `ProviderService`

No se implementará en esta versión un flujo para registrar proveedores ni administrar sus servicios.

---

# 4. Modelo User

## 4.1 Propósito

Representa a una persona registrada en PetCare. En el alcance actual, el usuario corresponde principalmente al propietario de una o varias mascotas.

## 4.2 Colección

```text
users
```

## 4.3 Estructura

```ts
User {
  _id: ObjectId
  name: string
  email: string
  passwordHash: string
  phone?: string
  avatarUrl?: string
  role: "owner"
  createdAt: Date
  updatedAt: Date
}
```

## 4.4 Campos

| Campo | Tipo | Requerido | Descripción |
|---|---|---:|---|
| `_id` | ObjectId | Sí | Identificador único del usuario |
| `name` | string | Sí | Nombre completo |
| `email` | string | Sí | Correo electrónico |
| `passwordHash` | string | Sí | Contraseña almacenada de forma segura |
| `phone` | string | No | Número telefónico |
| `avatarUrl` | string | No | URL de la imagen de perfil |
| `role` | string | Sí | Rol del usuario |
| `createdAt` | Date | Sí | Fecha de creación |
| `updatedAt` | Date | Sí | Fecha de última actualización |

### 4.5 Valores permitidos

Actualmente:

```text
role
└── owner
```

El modelo queda preparado para incorporar otros roles posteriormente, pero no se implementarán roles adicionales en esta versión.

---

# 5. Modelo Pet

## 5.1 Propósito

Representa una mascota registrada por un usuario.

## 5.2 Colección

```text
pets
```

## 5.3 Estructura

```ts
Pet {
  _id: ObjectId
  ownerId: ObjectId
  name: string
  species: "dog" | "cat" | "other"
  breed?: string
  birthDate?: Date
  gender?: "male" | "female"
  weight?: number
  photoUrl?: string
  active: boolean
  deletedAt?: Date
  createdAt: Date
  updatedAt: Date
}
```

## 5.4 Campos

| Campo | Tipo | Requerido | Descripción |
|---|---|---:|---|
| `_id` | ObjectId | Sí | Identificador único de la mascota |
| `ownerId` | ObjectId | Sí | Referencia al usuario propietario |
| `name` | string | Sí | Nombre de la mascota |
| `species` | string | Sí | Especie de la mascota |
| `breed` | string | No | Raza |
| `birthDate` | Date | No | Fecha de nacimiento |
| `gender` | string | No | Sexo de la mascota |
| `weight` | number | No | Peso de la mascota |
| `photoUrl` | string | No | URL de la fotografía |
| `active` | boolean | Sí | Indica si la mascota está activa |
| `deletedAt` | Date | No | Fecha en que la mascota fue desactivada |
| `createdAt` | Date | Sí | Fecha de creación |
| `updatedAt` | Date | Sí | Fecha de última actualización |

### 5.5 Valores permitidos

```text
species
├── dog
├── cat
└── other
```

```text
gender
├── male
└── female
```

### 5.6 Relación

Cada mascota pertenece a un único usuario:

```text
User 1 ──────── N Pet
```

La relación se representa mediante:

```text
pets.ownerId → users._id
```

### 5.7 Ciclo de vida y eliminación lógica

Las mascotas no se eliminan físicamente de MongoDB. `ServiceRequest` mantiene la referencia `serviceRequests.petId → pets._id` y el historial de solicitudes debe conservarse.

```text
active: true   → mascota activa
active: false  → mascota eliminada/desactivada
deletedAt      → fecha en que fue desactivada
```

Reglas:

- Al crear una mascota, `active` es `true` y `deletedAt` no se establece.
- Las consultas y actualizaciones normales consideran únicamente mascotas con `active: true`.
- Eliminar una mascota significa establecer `active: false` y `deletedAt: new Date()`; el documento permanece en la colección.
- La reactivación, si alguna vez se necesita, será una operación explícita e independiente.
- No se eliminan las solicitudes de servicio asociadas a una mascota desactivada.

---

# 6. Modelo Service

## 6.1 Propósito

Representa los servicios disponibles para solicitar dentro de PetCare.

Los servicios serán datos predeterminados y se cargarán mediante un script de seed.

## 6.2 Colección

```text
services
```

## 6.3 Estructura

```ts
Service {
  _id: ObjectId
  name: string
  description: string
  category: string
  imageUrl?: string
  durationMinutes?: number
  price?: number
  active: boolean
  createdAt: Date
  updatedAt: Date
}
```

## 6.4 Campos

| Campo | Tipo | Requerido | Descripción |
|---|---|---:|---|
| `_id` | ObjectId | Sí | Identificador único del servicio |
| `name` | string | Sí | Nombre del servicio |
| `description` | string | Sí | Descripción del servicio |
| `category` | string | Sí | Categoría del servicio |
| `imageUrl` | string | No | Imagen representativa |
| `durationMinutes` | number | No | Duración estimada |
| `price` | number | No | Precio de referencia |
| `active` | boolean | Sí | Indica si el servicio está disponible |
| `createdAt` | Date | Sí | Fecha de creación |
| `updatedAt` | Date | Sí | Fecha de actualización |

### 6.5 Gestión

No se implementará CRUD administrativo para servicios en esta versión.

Los registros iniciales serán proporcionados mediante:

```text
scripts/seed.ts
```

El frontend deberá consumir los servicios mediante la API y no depender directamente de datos hardcodeados en los componentes.

---

# 7. Modelo Provider

## 7.1 Propósito

Representa a los proveedores de servicios disponibles en PetCare.

Los proveedores serán datos predeterminados de demostración.

## 7.2 Colección

```text
providers
```

## 7.3 Estructura

```ts
Provider {
  _id: ObjectId
  name: string
  businessName?: string
  description: string
  phone?: string
  email?: string
  address?: string
  city?: string
  imageUrl?: string
  rating?: number
  reviewCount?: number
  active: boolean
  createdAt: Date
  updatedAt: Date
}
```

## 7.4 Campos

| Campo | Tipo | Requerido | Descripción |
|---|---|---:|---|
| `_id` | ObjectId | Sí | Identificador único del proveedor |
| `name` | string | Sí | Nombre del proveedor o profesional |
| `businessName` | string | No | Nombre comercial |
| `description` | string | Sí | Descripción del proveedor |
| `phone` | string | No | Teléfono |
| `email` | string | No | Correo electrónico |
| `address` | string | No | Dirección |
| `city` | string | No | Ciudad |
| `imageUrl` | string | No | Imagen del proveedor |
| `rating` | number | No | Calificación promedio |
| `reviewCount` | number | No | Número de reseñas |
| `active` | boolean | Sí | Indica si está disponible |
| `createdAt` | Date | Sí | Fecha de creación |
| `updatedAt` | Date | Sí | Fecha de actualización |

### 7.5 Gestión

No se implementará:

- Registro de proveedores.
- Inicio de sesión de proveedores.
- Panel administrativo de proveedores.
- CRUD de proveedores.
- Gestión de servicios por parte del proveedor.

Los datos iniciales serán cargados mediante el script de seed.

---

# 8. Modelo ServiceRequest

## 8.1 Propósito

Representa una solicitud de servicio realizada por un usuario para una de sus mascotas.

Es la entidad que conecta al usuario, mascota, servicio y proveedor.

## 8.2 Colección

```text
serviceRequests
```

## 8.3 Estructura

```ts
ServiceRequest {
  _id: ObjectId
  userId: ObjectId
  petId: ObjectId
  serviceId: ObjectId
  providerId: ObjectId
  status: "pending" | "confirmed" | "completed" | "cancelled"
  scheduledAt?: Date
  notes?: string
  createdAt: Date
  updatedAt: Date
}
```

## 8.4 Campos

| Campo | Tipo | Requerido | Descripción |
|---|---|---:|---|
| `_id` | ObjectId | Sí | Identificador de la solicitud |
| `userId` | ObjectId | Sí | Usuario que realiza la solicitud |
| `petId` | ObjectId | Sí | Mascota asociada |
| `serviceId` | ObjectId | Sí | Servicio solicitado |
| `providerId` | ObjectId | Sí | Proveedor seleccionado |
| `status` | string | Sí | Estado actual de la solicitud |
| `scheduledAt` | Date | No | Fecha y hora programada |
| `notes` | string | No | Observaciones del usuario |
| `createdAt` | Date | Sí | Fecha de creación |
| `updatedAt` | Date | Sí | Fecha de última actualización |

## 8.5 Estados

```text
pending
confirmed
completed
cancelled
```

### `pending`

La solicitud fue creada y está pendiente de confirmación.

### `confirmed`

La solicitud fue confirmada.

### `completed`

El servicio fue realizado.

### `cancelled`

La solicitud fue cancelada.

## 8.6 Reglas de actualización (PATCH)

La actualización de una solicitud se realiza siempre sobre una solicitud existente y del usuario autenticado.

### Campos mutables

```text
status
scheduledAt
notes
```

### Campos inmutables

```text
id / _id
userId
petId
serviceId
providerId
createdAt
updatedAt
```

`id` es la representación pública del `_id`; ambos identifican el mismo documento y no pueden modificarse. `userId` tampoco puede cambiar: una solicitud no se transfiere entre cuentas.

### Transiciones permitidas

```text
pending → confirmed
pending → cancelled

confirmed → completed
confirmed → cancelled
```

`completed` y `cancelled` son estados terminales: no tienen transiciones de salida.

No se permite:

- `pending → completed`
- reactivar una solicitud `cancelled`
- cancelar una solicitud `completed`
- volver de `confirmed` a `pending`

Enviar el mismo estado actual se considera un no-op: la solicitud conserva su estado y `updatedAt` no se modifica si no hay ningún otro cambio efectivo.

### Reglas de `scheduledAt`

- Solo es editable cuando la solicitud está `pending`.
- No es editable cuando está `confirmed`, `completed` o `cancelled`.
- `scheduledAt: null` en estado `pending` elimina la fecha programada del documento.
- En los demás estados, `scheduledAt: null` se rechaza.
- No se aplican todavía reglas sobre fechas pasadas.

### Reglas de `notes`

- Es editable cuando la solicitud está `pending` o `confirmed`.
- No es editable cuando está `completed` o `cancelled`.
- `notes: null` elimina la nota del documento.
- Una cadena vacía o compuesta únicamente por espacios se rechaza.

### Autorización

Toda actualización está limitada por la sesión HTTP-only:

```text
session → userId → requestId
```

El `userId` nunca se acepta desde el cliente. La búsqueda y la escritura se filtran por `_id + userId`; una solicitud de otro usuario se comporta como inexistente y responde `404`, sin revelar si existe.

### Limitación actual de roles

Actualmente el único rol definido es `owner`. Por ello, en esta iteración las transiciones se autorizan por ownership: el propietario de la solicitud puede aplicar las transiciones permitidas.

La futura introducción de roles de proveedor o administrador podrá restringir transiciones como `confirmed` y `completed`. No se definen roles nuevos en esta etapa.

---

# 9. Relaciones entre entidades

Las relaciones principales son:

```text
User
 │
 ├───────────────┐
 │               │
 │               ▼
 │              Pet
 │               │
 │               │
 ▼               │
ServiceRequest ◄─┘
 │
 ├──────────────► Service
 │
 └──────────────► Provider
```

En términos de cardinalidad:

```text
User 1 ──────── N Pet

User 1 ──────── N ServiceRequest

Pet 1 ───────── N ServiceRequest

Service 1 ───── N ServiceRequest

Provider 1 ──── N ServiceRequest

Provider 1 ──── N ProviderService

Service 1 ───── N ProviderService
```

Las relaciones se almacenarán mediante referencias `ObjectId`.

## 9.1 Relación N:N entre Provider y Service

Un proveedor puede ofrecer múltiples servicios y un servicio puede ser ofrecido por múltiples proveedores. La relación no se almacena con arrays de IDs ni con campos dentro de `Provider` o `Service`: se administra mediante la colección intermedia `providerServices`.

```text
Provider
   │
   │ 1:N
   ▼
ProviderService
   ▲
   │ N:1
   │
Service
```

```text
Provider 1:N ProviderService
Service  1:N ProviderService
```

Lo anterior equivale conceptualmente a una relación N:N entre `Provider` y `Service`:

```text
Provider N ──────── N Service
              │
              ▼
      providerServices
```

`ServiceRequest` conserva sus referencias principales:

```text
ServiceRequest
├── providerId → Provider
└── serviceId  → Service
```

La relación se valida en la creación (`POST /api/service-requests` comprueba que el proveedor ofrece el servicio) y, desde el catálogo de ofertas, también alimenta la lectura pública: `/services` lista **ofertas** (`GET /api/service-offerings`, `lib/repositories/service-offerings.ts`), una por relación activa enriquecida con su `Service` y su `Provider`, todos con `active: true`. El `id` público de cada oferta es el `_id` de la relación; las relaciones huérfanas (con servicio o proveedor inexistente o inactivo) no se exponen. Ninguna información del proveedor se duplica dentro de `Service`: el join se resuelve en lectura.

---

# 10. Reglas generales de datos

## 10.1 Identificadores

Todas las entidades utilizarán:

```ts
_id: ObjectId
```

No se crearán identificadores numéricos manuales.

## 10.2 Fechas

Los campos de fecha utilizarán:

```ts
Date
```

Los campos `createdAt` y `updatedAt` serán administrados por la aplicación.

## 10.3 Referencias

Las relaciones entre documentos utilizarán `ObjectId`.

Ejemplo:

```ts
ownerId: ObjectId
```

en lugar de almacenar directamente toda la información del usuario.

## 10.4 Validación

Los datos recibidos mediante la API deberán validarse antes de almacenarse en MongoDB.

La validación deberá impedir:

- Campos obligatorios ausentes.
- Tipos de datos incorrectos.
- Valores fuera de los enumerados permitidos.
- Identificadores inválidos.
- Datos que no correspondan al usuario autenticado.

---

# 11. Seed de datos

Los datos predeterminados de `Service` y `Provider` se cargarán mediante un script.

Estructura prevista:

```text
scripts/
└── seed.ts
```

El seed deberá:

1. Conectarse a MongoDB.
2. Crear o actualizar los servicios predeterminados.
3. Crear o actualizar los proveedores predeterminados, incluido su `businessName` (nombre comercial corto y coherente con `name`) que muestra el catálogo de ofertas.
4. Crear o actualizar las relaciones `providerServices` de los proveedores predeterminados.
5. Evitar duplicados cuando sea ejecutado nuevamente, incluido el par `providerId + serviceId`.
6. Informar en consola el resultado de la operación.

Los datos de seed no deberán estar definidos directamente dentro de los Route Handlers.

---

# 12. Índices

Inicialmente se consideran los siguientes índices:

### Users

```text
email
```

Debe ser único para evitar múltiples cuentas con el mismo correo.

### Pets

```text
ownerId
```

Permite consultar rápidamente las mascotas de un usuario.

### ServiceRequests

```text
{ userId: 1, petId: 1, status: 1 }
```

Índice compuesto que cubre las consultas por usuario (prefijo `userId`), por mascota dentro de ese usuario y por estado. Se inicializa junto con el resto de índices documentados en `lib/repositories/indexes.ts`.

### ProviderServices

```text
{ providerId: 1, serviceId: 1 } UNIQUE
```

Índice único compuesto: impide que exista más de una relación, activa o inactiva, con la misma combinación `providerId + serviceId`.

```text
{ serviceId: 1 }
```

Permite consultar los proveedores que ofrecen un servicio. Las consultas por proveedor quedan cubiertas por el prefijo `providerId` del índice único compuesto, por lo que no se documenta un índice `{ providerId: 1 }` separado.

### Sessions

```text
tokenHash
```

Debe ser único: identifica una sesión por el hash SHA-256 de su token.

```text
expiresAt
```

Índice TTL con `expireAfterSeconds: 0`. Es únicamente limpieza automática: la aplicación comprueba la expiración en cada lectura, porque MongoDB puede tardar en eliminar los documentos vencidos.

```text
userId
```

Permite invalidar todas las sesiones de un usuario (cerrar sesión en todos los dispositivos o cambio de contraseña).

---

# 13. Principios de implementación

Los siguientes principios deben mantenerse al implementar la base de datos:

1. Los modelos representan datos del dominio y no elementos visuales de la interfaz.
2. El frontend no debe conectarse directamente a MongoDB.
3. MongoDB debe ser accedido únicamente desde el servidor.
4. Las API de Next.js serán responsables de recibir y validar las solicitudes.
5. Los datos de `Service` y `Provider` serán administrados inicialmente mediante seed.
6. Los datos de `Pet` y `ServiceRequest` serán dinámicos.
7. No se implementará un flujo de proveedores en esta versión.
8. No se deben duplicar innecesariamente datos entre documentos relacionados.
9. Los cambios estructurales de los modelos deben actualizar primero este documento.
10. Los componentes del frontend deben consumir la API y no depender directamente de la estructura interna de MongoDB.

---

# 14. Alcance actual

La primera implementación de la base de datos tendrá como objetivo soportar:

- Registro y autenticación básica de usuarios.
- Registro, consulta, actualización y eliminación de mascotas.
- Consulta de servicios disponibles.
- Consulta de proveedores disponibles.
- Creación de solicitudes de servicio.
- Consulta de solicitudes del usuario.
- Actualización del estado de las solicitudes.

No forman parte del alcance actual:

- Registro de proveedores.
- Autenticación de proveedores.
- Panel administrativo.
- Gestión de proveedores.
- Creación de servicios por proveedores.
- Gestión de disponibilidad real de proveedores.
- Sistema de pagos.
- Sistema real de reseñas.
- Notificaciones externas.

---

# 15. Modelo Session

## 15.1 Propósito

Representa una sesión de autenticación activa. Es la entidad que permite mantener al usuario autenticado entre peticiones y revocar su acceso antes de que caduque.

## 15.2 Colección

```text
sessions
```

## 15.3 Estructura

```ts
Session {
  _id: ObjectId
  userId: ObjectId
  tokenHash: string
  expiresAt: Date
  createdAt: Date
  userAgent?: string
}
```

## 15.4 Campos

| Campo | Tipo | Requerido | Descripción |
|---|---|---:|---|
| `_id` | ObjectId | Sí | Identificador único de la sesión |
| `userId` | ObjectId | Sí | Referencia al usuario propietario de la sesión |
| `tokenHash` | string | Sí | SHA-256 (hex) del token de sesión |
| `expiresAt` | Date | Sí | Fecha en que la sesión deja de ser válida |
| `createdAt` | Date | Sí | Fecha de creación de la sesión |
| `userAgent` | string | No | Agente del cliente que abrió la sesión |

## 15.5 Relación

Cada sesión pertenece a un único usuario:

```text
User 1 ──────── N Session
```

La relación se representa mediante:

```text
sessions.userId → users._id
```

## 15.6 Reglas

- El token de sesión es aleatorio (32 bytes) y se envía al navegador únicamente en una cookie HTTP-only.
- En la colección se almacena solo `tokenHash`; el token original nunca se persiste.
- Las sesiones se validan comparando el hash del token recibido y comprobando `expiresAt > ahora`.
- El TTL de `expiresAt` es solo limpieza automática; no sustituye la comprobación de expiración de la aplicación.
- Cerrar sesión elimina el documento de la sesión, además de borrar la cookie.
- `userAgent` es informativo y opcional.

---

# 16. Modelo ProviderService

## 16.1 Propósito

Representa la relación muchos-a-muchos entre `Provider` y `Service`. Un proveedor puede ofrecer múltiples servicios y un servicio puede ser ofrecido por múltiples proveedores.

La relación se administra exclusivamente mediante esta colección intermedia: no se agrega `serviceId` dentro de `Provider`, no se agrega `providerId` dentro de `Service` y no se almacenan arrays de IDs para representarla.

## 16.2 Colección

```text
providerServices
```

## 16.3 Estructura

```ts
ProviderService {
  _id: ObjectId
  providerId: ObjectId
  serviceId: ObjectId
  active: boolean
  createdAt: Date
  updatedAt: Date
}
```

## 16.4 Campos

| Campo | Tipo | Requerido | Descripción |
|---|---|---:|---|
| `_id` | ObjectId | Sí | Identificador único de la relación |
| `providerId` | ObjectId | Sí | Referencia a `providers._id` |
| `serviceId` | ObjectId | Sí | Referencia a `services._id` |
| `active` | boolean | Sí | Indica si la relación está vigente |
| `createdAt` | Date | Sí | Fecha de creación |
| `updatedAt` | Date | Sí | Fecha de última actualización |

## 16.5 Relación

```text
Provider 1 ──── N ProviderService

Service  1 ───── N ProviderService
```

```text
providerServices.providerId → providers._id
providerServices.serviceId  → services._id
```

## 16.6 Reglas

- Un proveedor puede tener muchos servicios y un servicio puede tener muchos proveedores; la relación se administra mediante `providerServices`.
- No debe existir más de una relación, activa o inactiva, con la misma combinación `providerId + serviceId` (índice único compuesto).
- Una relación inactiva se conserva con `active: false` en lugar de eliminarse físicamente; si se reactiva, se actualiza el mismo documento.
- No se agregan campos adicionales como precio, duración o disponibilidad específicos del proveedor en esta etapa; solo deben incorporarse posteriormente si los requisitos funcionales los justifican.
- `ServiceRequest` mantiene sus referencias `providerId` y `serviceId` sin cambios. `providerServices` permitirá validar posteriormente que el proveedor seleccionado realmente ofrece el servicio solicitado.

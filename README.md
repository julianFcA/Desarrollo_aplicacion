# PetCare

Aplicación web para descubrir y solicitar servicios de cuidado de mascotas. Reúne una landing responsive, cuentas de usuario y un área privada para administrar mascotas y solicitudes.

## Funcionalidades

- Landing page adaptable a escritorio, tablet y móvil.
- Registro, inicio y cierre de sesión.
- Área privada con panel de inicio y gestión de mascotas.
- Catálogo de servicios y proveedores.
- Creación y consulta del historial de solicitudes.
- API con validación de datos y persistencia en MongoDB.
- Carga de imágenes mediante Cloudinary.

## Tecnologías

- Next.js 16 con App Router
- React 19 y TypeScript
- Tailwind CSS 4
- MongoDB
- Cloudinary

## Requisitos

- Node.js 20.9 o posterior
- npm
- Una instancia de MongoDB
- Una cuenta de Cloudinary para las cargas de imágenes

## Configuración local

1. Instala las dependencias:

   ```bash
   npm ci
   ```

2. Copia `.env.example` a `.env.local` y configura las credenciales de MongoDB y Cloudinary.

3. (Opcional) Carga los datos iniciales en MongoDB:

   ```bash
   npm run seed
   ```

4. Inicia el servidor de desarrollo:

   ```bash
   npm run dev
   ```

   Abre [http://localhost:3000](http://localhost:3000).

## Comandos

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Inicia Next.js en modo desarrollo |
| `npm run lint` | Ejecuta ESLint |
| `npm run build` | Genera la compilación de producción |
| `npm run start` | Sirve la compilación de producción |
| `npm run seed` | Carga los datos iniciales |
| `npm run db:indexes` | Crea los índices de MongoDB |

## Estructura

- `app/`: páginas, layouts y API routes.
- `components/`: componentes de interfaz agrupados por funcionalidad.
- `data/`: datos locales usados por la aplicación.
- `docs/`: diseño, arquitectura, autenticación y modelo de datos.
- `lib/`: acceso a servicios, persistencia y lógica compartida.
- `public/`: imágenes e ilustraciones.
- `scripts/`: tareas de inicialización de la base de datos.

## Documentación

Consulta [`docs/architecture.md`](docs/architecture.md), [`docs/database.md`](docs/database.md) y las guías de interfaz dentro de `docs/` para conocer las decisiones del proyecto.

No guardes credenciales reales en el repositorio. Usa `.env.local`, que está excluido de Git.

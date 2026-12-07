/**
 * Arranca `scripts/seed.ts` con el alias `@/` del `tsconfig.json`.
 *
 * Node no resuelve el alias `@/` ni los imports `./x` sin extensión; `jiti`
 * (el transpilador de TypeScript que ya usa Next y está instalado) sí. No se
 * abre una conexión nueva: el seed usa `getDatabase()` de
 * `lib/repositories/database.ts`, que reutiliza `lib/mongodb.ts`.
 *
 * Ejecución: `npm run seed` (carga `.env.local` con `--env-file-if-exists`).
 */
import path from "node:path";

import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url, {
  alias: { "@": path.resolve(process.cwd()) },
});

await jiti.import("./seed.ts");

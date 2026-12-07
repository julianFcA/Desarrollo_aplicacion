/**
 * Arranca `scripts/indexes.ts` con el alias `@/` del `tsconfig.json`.
 * Mismo motivo que `scripts/seed.mjs`: Node no resuelve el alias `@/` ni los
 * imports sin extensión; `jiti` (ya instalado con Next) sí.
 *
 * Ejecución: `npm run db:indexes` (carga `.env.local` con
 * `--env-file-if-exists`).
 */
import path from "node:path";

import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url, {
  alias: { "@": path.resolve(process.cwd()) },
});

await jiti.import("./indexes.ts");

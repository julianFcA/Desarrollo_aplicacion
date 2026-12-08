import type { Metadata } from "next";

import SwaggerApiExplorer from "@/components/api-docs/SwaggerApiExplorer";

export const metadata: Metadata = {
  title: "Documentación API | PetCare",
  description: "Explora y prueba los endpoints de PetCare.",
};

export default function ApiDocsPage() {
  return (
    <main className="min-h-screen bg-surface px-4 py-8 text-body md:px-8">
      <div className="mx-auto max-w-page">
        <h1 className="mb-2 text-h2 font-bold text-primary-500">
          API de PetCare
        </h1>
        <p className="mb-6 text-description text-secondary">
          Especificación OpenAPI y consola interactiva de los endpoints.
        </p>
        <SwaggerApiExplorer />
      </div>
    </main>
  );
}

import "server-only";

import { MongoClient } from "mongodb";

const globalForMongo = globalThis as typeof globalThis & {
  mongoClientPromise?: Promise<MongoClient>;
};

export class MongoConfigError extends Error {
  constructor() {
    super("MONGODB_URI no está definida");
    this.name = "MongoConfigError";
  }
}

/**
 * Obtiene la conexión compartida solo cuando una operación necesita MongoDB.
 * Así el build puede analizar rutas que no ejecutan persistencia aunque falte
 * la variable de entorno local.
 */
export function getMongoClient(): Promise<MongoClient> {
  if (globalForMongo.mongoClientPromise) {
    return globalForMongo.mongoClientPromise;
  }

  const uri = process.env.MONGODB_URI;

  if (!uri) {
    return Promise.reject(new MongoConfigError());
  }

  const client = new MongoClient(uri);
  const clientPromise = client.connect();

  globalForMongo.mongoClientPromise = clientPromise;

  void clientPromise.catch(() => {
    if (globalForMongo.mongoClientPromise === clientPromise) {
      delete globalForMongo.mongoClientPromise;
    }
  });

  return clientPromise;
}
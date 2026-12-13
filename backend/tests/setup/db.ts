/**
 * Shared MongoDB test helpers using an in-process MongoDB instance.
 * No external MongoDB installation required — the binary is downloaded
 * automatically by mongodb-memory-server on first run.
 */
import os from "os";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

let mongoServer: MongoMemoryServer;

export async function connectTestDB(): Promise<void> {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  // Provide the Node `os` module via runtimeAdapters so mongodb driver v7
  // avoids dynamic `import("os")`, which fails inside Jest's CJS VM runtime.
  await mongoose.connect(uri, {
    runtimeAdapters: { os },
  } as mongoose.ConnectOptions);
}

export async function disconnectTestDB(): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
  }
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
}

export async function clearCollections(): Promise<void> {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key]?.deleteMany({});
  }
}

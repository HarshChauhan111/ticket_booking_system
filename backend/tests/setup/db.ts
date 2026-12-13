/**
 * Shared MongoDB test helpers using an in-process MongoDB instance.
 * No external MongoDB installation required — the binary is downloaded
 * automatically by mongodb-memory-server on first run.
 */
import os from "os";
import mongoose from "mongoose";
import { MongoMemoryReplSet, MongoMemoryServer } from "mongodb-memory-server";

let mongoServer: MongoMemoryServer | undefined;
let mongoReplSet: MongoMemoryReplSet | undefined;

const mongooseTestOptions = {
  // Provide the Node `os` module via runtimeAdapters so mongodb driver v7
  // avoids dynamic `import("os")`, which fails inside Jest's CJS VM runtime.
  runtimeAdapters: { os },
} as mongoose.ConnectOptions;

export async function connectTestDB(): Promise<void> {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri, mongooseTestOptions);
}

export async function connectTestReplSet(): Promise<void> {
  mongoReplSet = await MongoMemoryReplSet.create({
    replSet: {
      count: 1,
      storageEngine: "wiredTiger",
    },
  });
  const uri = mongoReplSet.getUri();
  await mongoose.connect(uri, mongooseTestOptions);
}

export async function disconnectTestDB(): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
  }
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
    mongoServer = undefined;
  }
  if (mongoReplSet) {
    await mongoReplSet.stop();
    mongoReplSet = undefined;
  }
}

export async function clearCollections(): Promise<void> {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key]?.deleteMany({});
  }
}

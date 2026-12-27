import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MongoClient } from 'mongodb';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../../.mongo-data');

const CANDIDATE_MONGOD_PATHS = [
  'C:\\Program Files\\MongoDB\\Server\\8.3\\bin\\mongod.exe',
  'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe',
  'C:\\Program Files\\MongoDB\\Server\\7.0\\bin\\mongod.exe',
  'mongod',
];

async function findMongodBinary() {
  for (const p of CANDIDATE_MONGOD_PATHS) {
    if (p === 'mongod') return p;
    try {
      await fs.access(p);
      return p;
    } catch {
      // Try next path
    }
  }
  return 'mongod';
}

async function waitForMongo() {
  const client = new MongoClient('mongodb://127.0.0.1:27017/?serverSelectionTimeoutMS=2000');
  for (let attempt = 0; attempt < 20; attempt++) {
    try {
      await client.connect();
      await client.db('twiggy_genie').command({ ping: 1 });
      await client.close();
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
  throw new Error('Timed out waiting for mongod on port 27017');
}

async function main() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const mongodBin = await findMongodBinary();
  console.log(`Starting local MongoDB using: ${mongodBin}`);
  console.log(`Data directory: ${DATA_DIR}`);

  const child = spawn(
    mongodBin,
    ['--dbpath', DATA_DIR, '--port', '27017', '--bind_ip', '127.0.0.1'],
    { stdio: 'inherit' }
  );

  child.on('error', (err) => {
    console.error('Failed to start mongod:', err.message);
    process.exit(1);
  });

  await waitForMongo();
  console.log('MongoDB is running at mongodb://127.0.0.1:27017');
  console.log('Keep this terminal open while running Twiggy Genie.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

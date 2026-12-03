import dns from 'node:dns';
dns.setServers(['1.1.1.1', '8.8.8.8']);

import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI;
let client;
let database;

async function connectdb() {
  if (!uri) {
    throw new Error('MONGODB_URI is missing in .env');
  }

  client = new MongoClient(uri);
  await client.connect();
  database = client.db('to_do');

  await database.collection('email').createIndex({ email: 1 }, { unique: true });
  await database.collection('pending_registrations').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  await database.collection('pending_registrations').createIndex({ email: 1 }, { unique: true });
  await database.collection('tasks').createIndex({ userId: 1 });

  console.log('-- Database connected --');
}

function getdb() {
  if (!database) {
    throw new Error('Database is not connected');
  }
  return database;
}

export { connectdb, getdb };
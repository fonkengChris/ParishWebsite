import { describe, test, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import express from 'express';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

import authRoutes from './auth.js';
import userRoutes from './users.js';
import parishionerRoutes from './parishioners.js';
import parishConfigRoutes from './parishConfig.js';
import User from '../models/User.js';
import Parishioner from '../models/Parishioner.js';
import { syncAccountIndexes } from '../utils/accountIndexes.js';
import ParishConfig from '../models/ParishConfig.js';
import '../models/MissionStation.js'; // registered for populate()
import '../models/Apostolate.js';

const app = express();
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/parishioners', parishionerRoutes);
app.use('/api/parish-config', parishConfigRoutes);

const tokenFor = (user) =>
  jwt.sign(
    { userId: user._id, role: user.role, permissions: [], revokedPermissions: [] },
    process.env.JWT_SECRET || 'fallback-secret'
  );

const STRONG = 'Temp-pass1';

let mongo;
let admin;
let editor;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await syncAccountIndexes();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Parishioner.deleteMany({}), ParishConfig.deleteMany({})]);
  delete process.env.PARISH_ALLOW_SELF_REGISTRATION;
  admin = await User.create({ username: 'admin', passwordHash: 'x', role: 'admin' });
  editor = await User.create({ username: 'editor', passwordHash: 'x', role: 'editor' });
});

const registration = { firstName: 'Mary', lastName: 'Njoh', email: 'mary@example.com', password: 'secret1' };

describe('self-registration', () => {
  test('is closed by default', async () => {
    const res = await request(app).post('/api/auth/register').send(registration);
    expect(res.status).toBe(403);
    expect(await User.countDocuments({ email: 'mary@example.com' })).toBe(0);
  });

  test('opens when the parish config allows it', async () => {
    await ParishConfig.create({ key: 'default', allowSelfRegistration: true });
    const res = await request(app).post('/api/auth/register').send(registration);
    expect(res.status).toBe(201);
    expect(res.body.parishioner.firstName).toBe('Mary');
  });

  test('falls back to the env flag when no config document exists', async () => {
    process.env.PARISH_ALLOW_SELF_REGISTRATION = 'true';
    const res = await request(app).post('/api/auth/register').send(registration);
    expect(res.status).toBe(201);
  });

  test('the public config reports the setting', async () => {
    await ParishConfig.create({ key: 'default', allowSelfRegistration: true });
    const res = await request(app).get('/api/parish-config');
    expect(res.body.allowSelfRegistration).toBe(true);
  });
});

describe('admin-created accounts', () => {
  test('an admin creates a staff account that can then log in', async () => {
    const res = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send({ username: 'fr.paul', role: 'priest', password: STRONG });
    expect(res.status).toBe(201);
    expect(res.body.passwordHash).toBeUndefined();

    const login = await request(app).post('/api/auth/login').send({ username: 'fr.paul', password: STRONG });
    expect(login.status).toBe(200);
    expect(login.body.user.role).toBe('priest');
  });

  test('rejects weak passwords and duplicates', async () => {
    const auth = { Authorization: `Bearer ${tokenFor(admin)}` };
    const weak = await request(app).post('/api/users').set(auth).send({ username: 'a', role: 'editor', password: 'short' });
    expect(weak.status).toBe(400);
    const dup = await request(app).post('/api/users').set(auth).send({ username: 'editor', role: 'editor', password: STRONG });
    expect(dup.status).toBe(400);
  });

  test('non-admins cannot create accounts', async () => {
    const res = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${tokenFor(editor)}`)
      .send({ username: 'x', role: 'editor', password: STRONG });
    expect(res.status).toBe(403);
  });

  test('an admin resets a password, and cannot delete their own account', async () => {
    const auth = { Authorization: `Bearer ${tokenFor(admin)}` };
    const reset = await request(app).put(`/api/users/${editor._id}/password`).set(auth).send({ password: STRONG });
    expect(reset.status).toBe(200);
    const login = await request(app).post('/api/auth/login').send({ username: 'editor', password: STRONG });
    expect(login.status).toBe(200);

    const self = await request(app).delete(`/api/users/${admin._id}`).set(auth);
    expect(self.status).toBe(403);
  });

  test('deleting an account keeps its parishioner record', async () => {
    const record = await Parishioner.create({ user: editor._id, firstName: 'Ed', lastName: 'Itor' });
    const res = await request(app).delete(`/api/users/${editor._id}`).set('Authorization', `Bearer ${tokenFor(admin)}`);
    expect(res.status).toBe(200);
    const kept = await Parishioner.findById(record._id).lean();
    expect(kept).not.toBeNull();
    expect(kept.user).toBeUndefined();
  });
});

describe('parish register', () => {
  test('records need no account, and many can exist', async () => {
    const auth = { Authorization: `Bearer ${tokenFor(admin)}` };
    const a = await request(app).post('/api/parishioners').set(auth).send({ firstName: 'Grace', lastName: 'Ewane', phone: '+237 670 000 001' });
    const b = await request(app).post('/api/parishioners').set(auth).send({ firstName: 'Joseph', lastName: 'Mbella', email: 'JOSEPH@example.com', missionStation: '' });
    expect(a.status).toBe(201);
    expect(b.status).toBe(201);
    expect(b.body.email).toBe('joseph@example.com');
    expect(await Parishioner.countDocuments()).toBe(2);
  });

  test('the login link cannot be set through the API', async () => {
    const auth = { Authorization: `Bearer ${tokenFor(admin)}` };
    const res = await request(app).post('/api/parishioners').set(auth).send({ firstName: 'A', lastName: 'B', user: editor._id });
    expect(res.status).toBe(201);
    expect(res.body.user).toBeUndefined();
  });

  test('editors cannot manage the register', async () => {
    const res = await request(app)
      .post('/api/parishioners')
      .set('Authorization', `Bearer ${tokenFor(editor)}`)
      .send({ firstName: 'A', lastName: 'B' });
    expect(res.status).toBe(403);
  });
});

describe('index migration', () => {
  test('rebuilds old indexes that block accounts and records without an identifier', async () => {
    await Parishioner.collection.dropIndex('user_1');
    await Parishioner.collection.createIndex({ user: 1 }, { unique: true, name: 'user_1' });
    await Parishioner.collection.createIndex({ email: 1 }, { unique: true, name: 'email_1' });
    await User.collection.dropIndex('username_1');
    await User.collection.createIndex({ username: 1 }, { unique: true, name: 'username_1' });

    await syncAccountIndexes();

    const parishionerIndexes = await Parishioner.collection.indexes();
    expect(parishionerIndexes.find((i) => i.name === 'user_1').sparse).toBe(true);
    expect(parishionerIndexes.find((i) => i.name === 'email_1')).toBeUndefined();
    expect((await User.collection.indexes()).find((i) => i.name === 'username_1').sparse).toBe(true);

    // Two email-only accounts and two records with neither login nor email now coexist
    await User.create({ email: 'a@example.com', passwordHash: 'x', role: 'editor' });
    await User.create({ email: 'b@example.com', passwordHash: 'x', role: 'editor' });
    await Parishioner.create({ firstName: 'A', lastName: 'One' });
    await Parishioner.create({ firstName: 'B', lastName: 'Two' });
  });
});

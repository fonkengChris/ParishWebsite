import { describe, test, expect, beforeAll, afterAll } from '@jest/globals';
import express from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

import searchRoutes from './search.js';
import Announcement from '../models/Announcement.js';
import Event from '../models/Event.js';
import Sacrament from '../models/Sacrament.js';
import Prayer from '../models/Prayer.js';
import { excerpt, queryTerms, score } from '../utils/search.js';

const app = express();
app.use('/api/search', searchRoutes);

let mongo;
beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Announcement.create([
    { title: 'Baptism preparation class', content: 'Parents meet in the hall after the 9:30 Mass.', date: new Date('2026-12-01') },
    { title: 'Parish Council', content: 'The council discusses the baptism schedule for next year.', date: new Date('2026-12-05') },
    { title: 'Old notice about baptism', content: 'Hidden', date: new Date('2026-01-01'), isActive: false },
  ]);
  await Event.create({ title: 'Christmas Eve Vigil', description: 'Carols before Mass', startDate: new Date('2026-12-24T17:00:00Z') });
  await Sacrament.create({ name: 'Baptism', description: 'Initiation into the Christian faith.' });
  await Prayer.create({ title: 'Morning offering', content: 'O Jesus, through the Immaculate Heart of Mary (a+b)', category: 'morning' });
});
afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('GET /api/search', () => {
  test('finds matching content across types, title matches first, active only', async () => {
    const res = await request(app).get('/api/search').query({ q: 'baptism' });
    expect(res.status).toBe(200);
    const titles = res.body.results.map((r) => `${r.type}:${r.title}`);
    expect(titles).toEqual(expect.arrayContaining(['announcement:Baptism preparation class', 'announcement:Parish Council', 'sacrament:Baptism']));
    expect(titles).not.toContain('announcement:Old notice about baptism');
    // The council notice only mentions baptism in its body, so it ranks below the title matches.
    expect(titles[titles.length - 1]).toBe('announcement:Parish Council');
  });

  test('requires every word to match', async () => {
    const res = await request(app).get('/api/search').query({ q: 'christmas carols' });
    expect(res.body.results.map((r) => r.title)).toEqual(['Christmas Eve Vigil']);
    expect((await request(app).get('/api/search').query({ q: 'christmas easter' })).body.results).toEqual([]);
  });

  test('treats regex characters literally and ignores one-letter queries', async () => {
    expect((await request(app).get('/api/search').query({ q: '(a+b)' })).body.results.map((r) => r.title)).toEqual(['Morning offering']);
    expect((await request(app).get('/api/search').query({ q: '.*' })).body.results).toEqual([]);
    expect((await request(app).get('/api/search').query({ q: 'a' })).body.results).toEqual([]);
  });

  test('rejects very long queries', async () => {
    expect((await request(app).get('/api/search').query({ q: 'x'.repeat(101) })).status).toBe(400);
  });
});

describe('search helpers', () => {
  test('excerpt centres on the first match and strips markup', () => {
    const text = `${'Lorem ipsum dolor sit amet. '.repeat(10)}<b>Confession</b> is on Saturday at four.`;
    const out = excerpt([text], queryTerms('confession'), 80);
    expect(out.startsWith('…')).toBe(true);
    expect(out).toContain('Confession is on Saturday');
    expect(out).not.toContain('<b>');
    // starts on a whole word of the text, not halfway through one
    const firstWord = out.slice(1).split(' ')[0];
    expect(` ${text.replace(/<[^>]*>/g, '')} `).toContain(` ${firstWord} `);
  });

  test('score ranks a full title match above a partial one above a body match', () => {
    const terms = queryTerms('first communion');
    expect(score('First Communion', 'first communion', terms)).toBe(3);
    expect(score('Communion class', 'first communion', terms)).toBe(2);
    expect(score('Parish news', 'first communion', terms)).toBe(1);
  });
});

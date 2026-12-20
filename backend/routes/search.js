import express from 'express';
import Announcement from '../models/Announcement.js';
import Event from '../models/Event.js';
import Sermon from '../models/Sermon.js';
import Prayer from '../models/Prayer.js';
import Sacrament from '../models/Sacrament.js';
import ParishService from '../models/ParishService.js';
import Apostolate from '../models/Apostolate.js';
import MissionStation from '../models/MissionStation.js';
import { buildFilter, excerpt, queryTerms, score } from '../utils/search.js';

const router = express.Router();

/**
 * What can be searched: each public collection, its title field, the text fields to match,
 * and a date to show. Only active items are searched; the frontend turns `type` + `id`
 * into the right link.
 */
const SOURCES = [
  { type: 'announcement', model: Announcement, title: 'title', fields: ['title', 'content'], date: 'date' },
  { type: 'event', model: Event, title: 'title', fields: ['title', 'description', 'location'], date: 'startDate' },
  { type: 'sermon', model: Sermon, title: 'title', fields: ['title', 'content', 'preacher', 'reading'], date: 'date' },
  { type: 'prayer', model: Prayer, title: 'title', fields: ['title', 'content', 'category'] },
  { type: 'sacrament', model: Sacrament, title: 'name', fields: ['name', 'description', 'availability', 'procedure'] },
  { type: 'service', model: ParishService, title: 'name', fields: ['name', 'description', 'details'] },
  { type: 'apostolate', model: Apostolate, title: 'name', fields: ['name', 'description'] },
  { type: 'station', model: MissionStation, title: 'name', fields: ['name', 'location', 'description'] },
];
const PER_TYPE = 6;

/**
 * GET /api/search?q=…
 * Public. Matches every word of the query (2+ letters, up to 5 words) against the parish's
 * announcements, events, sermons, prayers, sacraments, formation, apostolates and mission
 * stations. Title matches rank first.
 */
router.get('/', async (req, res) => {
  const q = String(req.query.q ?? '').trim();
  if (q.length > 100) return res.status(400).json({ message: 'Search is limited to 100 characters' });
  const terms = queryTerms(q);
  if (terms.length === 0) return res.json({ query: q, results: [] });

  try {
    const groups = await Promise.all(
      SOURCES.map(async (src) => {
        const docs = await src.model
          .find({ isActive: { $ne: false }, ...buildFilter(terms, src.fields) })
          .select([...src.fields, src.date, src.type === 'sermon' ? 'type' : null].filter(Boolean).join(' '))
          .sort(src.date ? { [src.date]: -1 } : { [src.title]: 1 })
          .limit(PER_TYPE)
          .lean();
        return docs.map((doc) => ({
          type: src.type,
          id: String(doc._id),
          title: doc[src.title],
          snippet: excerpt(src.fields.filter((f) => f !== src.title).map((f) => doc[f]), terms),
          date: src.date && doc[src.date] ? new Date(doc[src.date]).toISOString() : null,
          ...(src.type === 'sermon' ? { kind: doc.type || 'sermon' } : {}),
          score: score(doc[src.title], q, terms),
        }));
      })
    );
    const results = groups.flat().sort((a, b) => b.score - a.score);
    res.set('Cache-Control', 'public, max-age=60');
    res.json({ query: q, results });
  } catch (error) {
    console.error('Search failed:', error);
    res.status(500).json({ message: 'Search failed', error: error.message });
  }
});

export default router;

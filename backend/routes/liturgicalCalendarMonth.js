import express from 'express';
import LiturgicalColorOverride from '../models/LiturgicalColorOverride.js';
import { getMonthCalendar, toISODate } from '../utils/liturgicalMonth.js';

const router = express.Router();

/**
 * GET /api/liturgical-calendar?month=YYYY-MM  (default: this month)
 * Public. Every day of the month with its season and week, liturgical colour (admin overrides
 * included) and celebrations.
 */
router.get('/', async (req, res) => {
  const now = new Date();
  let year = now.getFullYear();
  let month = now.getMonth() + 1;
  if (req.query.month !== undefined) {
    const match = /^(\d{4})-(\d{2})$/.exec(String(req.query.month));
    if (!match || Number(match[2]) < 1 || Number(match[2]) > 12 || Number(match[1]) < 1900 || Number(match[1]) > 2200) {
      return res.status(400).json({ message: 'month must be YYYY-MM' });
    }
    year = Number(match[1]);
    month = Number(match[2]);
  }
  try {
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59, 999);
    const docs = await LiturgicalColorOverride.find({ date: { $gte: start, $lte: end } }).lean();
    const overrides = new Map(docs.map((o) => [toISODate(new Date(o.date)), { color: o.color, reason: o.reason }]));
    res.set('Cache-Control', 'public, max-age=600');
    res.json(await getMonthCalendar(year, month, overrides));
  } catch (error) {
    console.error('Error building the liturgical calendar:', error);
    res.status(500).json({ message: 'Error building the liturgical calendar', error: error.message });
  }
});

export default router;

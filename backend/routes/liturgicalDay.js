import express from 'express';
import { getLiturgicalDay } from '../utils/liturgicalDay.js';

const router = express.Router();

/**
 * GET /api/liturgical-day
 * Public. The season and week of the Church's year for today, or for ?date=YYYY-MM-DD,
 * with a countdown to Christmas (Advent) or Easter (Lent, Holy Week, Triduum).
 */
router.get('/', (req, res) => {
  const { date } = req.query;
  let day = new Date();
  if (date !== undefined) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date));
    if (!match) {
      return res.status(400).json({ message: 'date must be in YYYY-MM-DD format' });
    }
    // Local date, not `new Date("YYYY-MM-DD")`, which parses as UTC midnight.
    day = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    if (Number.isNaN(day.getTime())) {
      return res.status(400).json({ message: 'Invalid date' });
    }
  }
  try {
    res.set('Cache-Control', 'public, max-age=300');
    res.json(getLiturgicalDay(day));
  } catch (error) {
    console.error('Error getting liturgical day:', error);
    res.status(500).json({ message: 'Error retrieving liturgical day', error: error.message });
  }
});

export default router;

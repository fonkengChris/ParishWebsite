import express from 'express';
import MissionStation from '../models/MissionStation.js';
import { authenticate, requirePermission } from '../middleware/auth.js';

const router = express.Router();

// Only one station can be the parish church: marking one clears the flag on the rest.
const clearOtherParishChurches = async (station) => {
  if (station?.isParishChurch) {
    await MissionStation.updateMany(
      { _id: { $ne: station._id }, isParishChurch: true },
      { $set: { isParishChurch: false } }
    );
  }
};

// Get all active mission stations (public)
router.get('/', async (req, res) => {
  try {
    const stations = await MissionStation.find({ isActive: true })
      .sort({ name: 1 });
    res.json(stations);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get all mission stations (admin)
router.get('/all', authenticate, requirePermission('MissionStations'), async (req, res) => {
  try {
    const stations = await MissionStation.find().sort({ name: 1 });
    res.json(stations);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get single mission station
router.get('/:id', async (req, res) => {
  try {
    const station = await MissionStation.findById(req.params.id);
    if (!station) {
      return res.status(404).json({ message: 'Mission station not found' });
    }
    res.json(station);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create mission station (admin)
router.post('/', authenticate, requirePermission('MissionStations'), async (req, res) => {
  try {
    const station = new MissionStation(req.body);
    await station.save();
    await clearOtherParishChurches(station);
    res.status(201).json(station);
  } catch (error) {
    res.status(400).json({ message: 'Error creating mission station', error: error.message });
  }
});

// Update mission station (admin)
router.put('/:id', authenticate, requirePermission('MissionStations'), async (req, res) => {
  try {
    const station = await MissionStation.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!station) {
      return res.status(404).json({ message: 'Mission station not found' });
    }
    await clearOtherParishChurches(station);
    res.json(station);
  } catch (error) {
    res.status(400).json({ message: 'Error updating mission station', error: error.message });
  }
});

// Delete mission station (admin)
router.delete('/:id', authenticate, requirePermission('MissionStations'), async (req, res) => {
  try {
    const station = await MissionStation.findByIdAndDelete(req.params.id);
    if (!station) {
      return res.status(404).json({ message: 'Mission station not found' });
    }
    res.json({ message: 'Mission station deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

export default router;


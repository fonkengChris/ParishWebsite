import express from 'express';
import Parishioner from '../models/Parishioner.js';
import User from '../models/User.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { can } from '../utils/permissions.js';

const router = express.Router();

// A parishioner record as staff may write it. The login link (`user`) is never set from a
// request body — it only comes from self-registration — and a blank mission station clears it.
const recordFields = (body) => {
  const data = { ...body };
  ['_id', 'user', 'createdAt', 'updatedAt', '__v'].forEach((field) => delete data[field]);
  if (data.missionStation === '') data.missionStation = null;
  if (typeof data.email === 'string') data.email = data.email.trim().toLowerCase();
  return data;
};

// A profile may only be read or changed by the parishioner it belongs to, or by staff who manage parishioners
const requireProfileOwnerOrAdmin = async (req, res, next) => {
  try {
    if (can(req.user, 'Parishioners')) return next();
    const user = await User.findById(req.user.userId).select('parishioner');
    if (user?.parishioner && user.parishioner.toString() === req.params.id) return next();
    return res.status(403).json({ message: 'You can only access your own profile' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get parishioner profile by ID (owner or admin)
router.get('/profile/:id', authenticate, requireProfileOwnerOrAdmin, async (req, res) => {
  try {
    const parishioner = await Parishioner.findById(req.params.id)
      .populate('user', 'email role')
      .populate('missionStation', 'name location')
      .populate('apostolates', 'name');
    if (!parishioner) {
      return res.status(404).json({ message: 'Parishioner not found' });
    }
    res.json(parishioner);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update parishioner profile by ID (owner or admin)
// Restricted fields (user, isActive) cannot be updated through this endpoint
router.put('/profile/:id', authenticate, requireProfileOwnerOrAdmin, async (req, res) => {
  try {
    // Fields that should NOT be updatable through public profile endpoint
    const restrictedFields = ['_id', 'user', 'isActive', 'createdAt', 'updatedAt'];
    
    // Filter out restricted fields
    const updateData = { ...req.body };
    restrictedFields.forEach(field => {
      delete updateData[field];
    });
    
    const parishioner = await Parishioner.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    )
      .populate('user', 'email role')
      .populate('missionStation', 'name location')
      .populate('apostolates', 'name');
    if (!parishioner) {
      return res.status(404).json({ message: 'Parishioner not found' });
    }
    res.json(parishioner);
  } catch (error) {
    res.status(400).json({ message: 'Error updating parishioner', error: error.message });
  }
});

// Get all parishioners (admin only)
router.get('/', authenticate, requirePermission('Parishioners'), async (req, res) => {
  try {
    const parishioners = await Parishioner.find()
      .populate('user', 'email role')
      .populate('missionStation', 'name location')
      .populate('apostolates', 'name')
      .sort({ lastName: 1, firstName: 1 });
    res.json(parishioners);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Add a parishioner to the register (admin only). No account is created: most parishioners
// never log in, and the office keeps their record and contact details here.
router.post('/', authenticate, requirePermission('Parishioners'), async (req, res) => {
  try {
    const data = recordFields(req.body);
    if (!data.firstName?.trim() || !data.lastName?.trim()) {
      return res.status(400).json({ message: 'First name and last name are required' });
    }
    const created = await Parishioner.create(data);
    const parishioner = await Parishioner.findById(created._id)
      .populate('user', 'email role')
      .populate('missionStation', 'name location')
      .populate('apostolates', 'name');
    res.status(201).json(parishioner);
  } catch (error) {
    res.status(400).json({ message: 'Error adding parishioner', error: error.message });
  }
});

// Get single parishioner (admin only)
router.get('/:id', authenticate, requirePermission('Parishioners'), async (req, res) => {
  try {
    const parishioner = await Parishioner.findById(req.params.id)
      .populate('user', 'email role')
      .populate('missionStation', 'name location')
      .populate('apostolates', 'name');
    if (!parishioner) {
      return res.status(404).json({ message: 'Parishioner not found' });
    }
    res.json(parishioner);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update parishioner (admin only)
router.put('/:id', authenticate, requirePermission('Parishioners'), async (req, res) => {
  try {
    const updateData = recordFields(req.body);
    
    const parishioner = await Parishioner.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    )
      .populate('user', 'email role')
      .populate('missionStation', 'name location')
      .populate('apostolates', 'name');
    if (!parishioner) {
      return res.status(404).json({ message: 'Parishioner not found' });
    }
    res.json(parishioner);
  } catch (error) {
    res.status(400).json({ message: 'Error updating parishioner', error: error.message });
  }
});

// Delete parishioner (admin only)
router.delete('/:id', authenticate, requirePermission('Parishioners'), async (req, res) => {
  try {
    const parishioner = await Parishioner.findByIdAndDelete(req.params.id);
    if (!parishioner) {
      return res.status(404).json({ message: 'Parishioner not found' });
    }
    // A linked account stays (it may be staff) but no longer points at the deleted record
    if (parishioner.user) {
      await User.updateOne({ _id: parishioner.user }, { $set: { parishioner: null } });
    }
    res.json({ message: 'Parishioner deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

export default router;


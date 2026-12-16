import express from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Parishioner from '../models/Parishioner.js';
import RefreshToken from '../models/RefreshToken.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { ROLES, GRANTABLE, canGrantRole, isTopRank, normalizeAdjustments } from '../utils/permissions.js';
import { validatePassword } from '../utils/passwordValidation.js';

const router = express.Router();

// Get all users (admin/parish-priest only)
router.get('/', authenticate, requirePermission('Users'), async (req, res) => {
  try {
    const users = await User.find()
      .select('-passwordHash')
      .populate('parishioner', 'firstName lastName email')
      .sort({ createdAt: -1 });
    
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get single user by ID (admin/parish-priest only)
router.get('/:id', authenticate, requirePermission('Users'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-passwordHash')
      .populate('parishioner', 'firstName lastName email');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Passwords an admin sets for someone always follow the strong rules
const checkPassword = (password, res) => {
  const { isValid, errors } = validatePassword(password);
  if (!isValid) {
    res.status(400).json({ message: 'Password does not meet requirements', errors });
    return false;
  }
  return true;
};

const hashPassword = async (password) => bcrypt.hash(password, await bcrypt.genSalt(10));

// Create an account (admin/parish-priest only). Accounts are invite-only: this is how editors,
// priests and other staff get one. The admin sets a temporary password and passes it on.
router.post('/', authenticate, requirePermission('Users'), async (req, res) => {
  try {
    const username = req.body.username?.trim() || undefined;
    const email = req.body.email?.trim().toLowerCase() || undefined;
    const { role, password } = req.body;

    if (!username && !email) {
      return res.status(400).json({ message: 'A username or an email is required' });
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: 'Invalid email' });
    }
    if (!ROLES.includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }
    if (!canGrantRole(req.user.role, role)) {
      return res.status(403).json({ message: 'You cannot create an account above your own role' });
    }
    if (!checkPassword(password, res)) return;

    const clash = await User.findOne({
      $or: [username && { username }, email && { email }].filter(Boolean)
    });
    if (clash) {
      return res.status(400).json({ message: 'An account with this username or email already exists' });
    }

    const user = await User.create({
      username,
      email,
      role,
      passwordHash: await hashPassword(password)
    });

    const { passwordHash, ...safe } = user.toObject();
    res.status(201).json(safe);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'An account with this username or email already exists' });
    }
    res.status(400).json({ message: 'Error creating account', error: error.message });
  }
});

// Loads the target user for a change by an admin, refusing self-service and higher ranks.
// Sends the error response and returns null when the change isn't allowed.
const loadManagedUser = async (req, res, action) => {
  if (req.user.userId === req.params.id) {
    res.status(403).json({ message: `You cannot ${action} your own account here` });
    return null;
  }
  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404).json({ message: 'User not found' });
    return null;
  }
  if (!canGrantRole(req.user.role, user.role)) {
    res.status(403).json({ message: `You cannot ${action} an account above your own role` });
    return null;
  }
  return user;
};

// Set a new (temporary) password for someone who has forgotten theirs (admin/parish-priest only)
router.put('/:id/password', authenticate, requirePermission('Users'), async (req, res) => {
  try {
    if (!checkPassword(req.body.password, res)) return;
    const user = await loadManagedUser(req, res, 'reset the password of');
    if (!user) return;

    user.passwordHash = await hashPassword(req.body.password);
    await user.save();
    // Sign them out everywhere so the old password's sessions end
    await RefreshToken.deleteMany({ userId: user._id });

    res.json({ message: 'Password reset' });
  } catch (error) {
    res.status(400).json({ message: 'Error resetting password', error: error.message });
  }
});

// Remove an account (admin/parish-priest only). A linked parishioner record is kept — it is
// part of the parish register — and simply no longer has a login.
router.delete('/:id', authenticate, requirePermission('Users'), async (req, res) => {
  try {
    const user = await loadManagedUser(req, res, 'delete');
    if (!user) return;

    await RefreshToken.deleteMany({ userId: user._id });
    await Parishioner.updateOne({ user: user._id }, { $unset: { user: 1 } });
    await user.deleteOne();

    res.json({ message: 'Account deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting account', error: error.message });
  }
});

// Update user role (admin/parish-priest only)
router.put('/:id/role', authenticate, requirePermission('Users'), async (req, res) => {
  try {
    const { role } = req.body;
    
    if (!role) {
      return res.status(400).json({ message: 'Role is required' });
    }
    
    if (!ROLES.includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }

    if (!canGrantRole(req.user.role, role)) {
      return res.status(403).json({ message: 'You cannot grant a role above your own' });
    }
    
    // Prevent users from changing their own role (security measure)
    if (req.user.userId === req.params.id) {
      return res.status(403).json({ message: 'You cannot change your own role' });
    }
    
    const user = await User.findById(req.params.id).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!canGrantRole(req.user.role, user.role)) {
      return res.status(403).json({ message: 'You cannot change the role of a user above your own' });
    }

    user.role = role;
    // Keep only the grants/revocations that still mean something for the new role
    Object.assign(user, normalizeAdjustments(role, user.permissions, user.revokedPermissions));
    await user.save();
    
    res.json(user);
  } catch (error) {
    res.status(400).json({ message: 'Error updating user role', error: error.message });
  }
});

// Set a user's individual adjustments: areas granted on top of their role, and areas their
// role gives that are revoked (admin/parish-priest only)
router.put('/:id/permissions', authenticate, requirePermission('Users'), async (req, res) => {
  try {
    const { permissions, revokedPermissions = [] } = req.body;

    if (!Array.isArray(permissions) || !Array.isArray(revokedPermissions)) {
      return res.status(400).json({ message: 'Permissions must be lists' });
    }

    const invalid = [...permissions, ...revokedPermissions].filter((p) => !GRANTABLE.includes(p));
    if (invalid.length) {
      return res.status(400).json({ message: `Cannot adjust: ${invalid.join(', ')}` });
    }

    if (req.user.userId === req.params.id) {
      return res.status(403).json({ message: 'You cannot change your own permissions' });
    }

    const user = await User.findById(req.params.id).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!canGrantRole(req.user.role, user.role)) {
      return res.status(403).json({ message: 'You cannot change the permissions of a user above your own' });
    }

    if (isTopRank(user.role)) {
      return res.status(400).json({ message: 'Admins and parish priests always have full access' });
    }

    Object.assign(user, normalizeAdjustments(user.role, permissions, revokedPermissions));
    await user.save();

    res.json(user);
  } catch (error) {
    res.status(400).json({ message: 'Error updating permissions', error: error.message });
  }
});

export default router;


import mongoose from 'mongoose';

const parishionerSchema = new mongoose.Schema({
  // Optional login account. Most parishioners are records the parish office keeps, with no
  // account; only those who self-register (where the parish allows it) are linked to a User.
  // Sparse so any number of records can have no user; never store `user: null`.
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    unique: true,
    sparse: true
  },
  firstName: {
    type: String,
    required: true,
    trim: true
  },
  lastName: {
    type: String,
    required: true,
    trim: true
  },
  // Contact email for records without an account (account holders also have User.email)
  email: {
    type: String,
    trim: true,
    lowercase: true
  },
  phone: {
    type: String,
    trim: true
  },
  dateOfBirth: {
    type: Date
  },
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: String
  },
  missionStation: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MissionStation'
  },
  familyMembers: [{
    name: String,
    relationship: String,
    dateOfBirth: Date
  }],
  sacraments: {
    baptism: { date: Date, location: String },
    firstCommunion: { date: Date, location: String },
    confirmation: { date: Date, location: String },
    marriage: { date: Date, location: String }
  },
  apostolates: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Apostolate'
  }],
  notes: {
    type: String
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

const Parishioner = mongoose.model('Parishioner', parishionerSchema);

/**
 * Older databases have `user_1` as a plain unique index (from when every parishioner had an
 * account), which rejects a second record without a user. Rebuild it as sparse. Idempotent.
 */
export const ensureParishionerIndexes = async () => {
  const indexes = await Parishioner.collection.indexes().catch(() => []);
  const userIndex = indexes.find((i) => i.name === 'user_1');
  if (userIndex && !userIndex.sparse) {
    await Parishioner.collection.dropIndex('user_1');
  }
  await Parishioner.syncIndexes();
};

export default Parishioner;


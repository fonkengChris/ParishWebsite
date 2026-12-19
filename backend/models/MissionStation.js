import mongoose from 'mongoose';

const missionStationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  location: {
    type: String,
    default: ''
  },
  description: {
    type: String,
    default: ''
  },
  // The parish church itself (as opposed to an outstation). Its schedule is the one shown on
  // the Home page. At most one station has this set; the routes clear it on the others.
  isParishChurch: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

export default mongoose.model('MissionStation', missionStationSchema);


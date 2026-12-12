import mongoose from 'mongoose';

const geocodeCacheSchema = new mongoose.Schema({
  key: {
    type: String,
    required: true,
    unique: true,
  },
  areaName: {
    type: String,
    default: null,
  },
  city: {
    type: String,
    default: null,
  },
  expireAt: {
    type: Date,
    required: true,
  },
});

geocodeCacheSchema.index({ expireAt: 1 }, { expireAfterSeconds: 0 });

export const GeocodeCache =
  mongoose.models.GeocodeCache || mongoose.model('GeocodeCache', geocodeCacheSchema);

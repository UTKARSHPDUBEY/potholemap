import mongoose from 'mongoose';

const rateLimitEventSchema = new mongoose.Schema({
  key: {
    type: String,
    required: true,
  },
  expireAt: {
    type: Date,
    required: true,
  },
});

// MongoDB TTL monitor removes expired documents automatically
rateLimitEventSchema.index({ expireAt: 1 }, { expireAfterSeconds: 0 });
rateLimitEventSchema.index({ key: 1, expireAt: 1 });

export const RateLimitEvent =
  mongoose.models.RateLimitEvent || mongoose.model('RateLimitEvent', rateLimitEventSchema);

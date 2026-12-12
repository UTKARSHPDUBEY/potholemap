import mongoose from 'mongoose';
import {
  DESCRIPTION_MAX_LENGTH,
  ISSUE_TYPES,
  LOCATION_SOURCES,
  REPORT_STATUSES,
  SEVERITIES,
} from '../config/constants.js';

const reportSchema = new mongoose.Schema(
  {
    issueType: {
      type: String,
      enum: ISSUE_TYPES,
      required: true,
    },
    severity: {
      type: String,
      enum: SEVERITIES,
      required: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: DESCRIPTION_MAX_LENGTH,
      default: '',
    },
    photoUrl: {
      type: String,
      required: true,
      trim: true,
    },
    completionPhotoUrl: {
      type: String,
      trim: true,
      default: null,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        required: true,
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        required: true,
        validate: {
          validator(coords) {
            return (
              Array.isArray(coords) &&
              coords.length === 2 &&
              Number.isFinite(coords[0]) &&
              Number.isFinite(coords[1]) &&
              coords[0] >= -180 &&
              coords[0] <= 180 &&
              coords[1] >= -90 &&
              coords[1] <= 90
            );
          },
          message: 'Location coordinates must be valid [lng, lat]',
        },
      },
    },
    areaName: {
      type: String,
      trim: true,
      default: null,
    },
    city: {
      type: String,
      trim: true,
      default: null,
    },
    locationSource: {
      type: String,
      enum: LOCATION_SOURCES,
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(REPORT_STATUSES),
      default: REPORT_STATUSES.OPEN,
      required: true,
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    upvotes: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
      ],
      default: [],
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

reportSchema.index({ location: '2dsphere' });
reportSchema.index({ status: 1, createdAt: -1 });

export const Report = mongoose.models.Report || mongoose.model('Report', reportSchema);

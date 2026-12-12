import mongoose from 'mongoose';
import {
  MAP_BBOX_MAX_LIMIT,
  NEARBY_MAX_RESULTS,
  REPORT_STATUSES,
  UPLOAD_FOLDERS,
} from '../config/constants.js';
import { Report } from '../models/Report.js';
import { AppError } from '../utils/AppError.js';
import { geocodingService } from './geocodingService.js';
import { uploadService } from './uploadService.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseBbox(rawBbox) {
  const parts = rawBbox.split(',').map((part) => Number(part.trim()));
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'bbox must be 4 comma-separated numbers: minLng,minLat,maxLng,maxLat'
    );
  }

  const [minLng, minLat, maxLng, maxLat] = parts;
  if (
    minLng < -180 ||
    maxLng > 180 ||
    minLat < -90 ||
    maxLat > 90 ||
    minLng >= maxLng ||
    minLat >= maxLat
  ) {
    throw new AppError(400, 'VALIDATION_ERROR', 'bbox coordinates are out of range or inverted');
  }

  return [minLng, minLat, maxLng, maxLat];
}

function buildFilter({ status, issueType, severity, area }) {
  const filter = {};
  if (status) filter.status = status;
  if (issueType) filter.issueType = issueType;
  if (severity) filter.severity = severity;
  if (area) {
    const pattern = new RegExp(escapeRegex(area), 'i');
    filter.$or = [{ areaName: pattern }, { city: pattern }];
  }
  return filter;
}

export const reportService = {
  async createReport({
    issueType,
    severity,
    description,
    photoUrl,
    lat,
    lng,
    locationSource,
    userId,
  }) {
    const verifiedAsset = await uploadService.verifyAsset(photoUrl, UPLOAD_FOLDERS.REPORT);
    const { areaName, city } = await geocodingService.reverseGeocode(lat, lng);

    const report = await Report.create({
      issueType,
      severity,
      description,
      photoUrl: verifiedAsset.secureUrl,
      location: {
        type: 'Point',
        coordinates: [lng, lat],
      },
      areaName,
      city,
      locationSource,
      status: REPORT_STATUSES.OPEN,
      submittedBy: userId,
    });

    return report.populate('submittedBy', 'name');
  },

  async findNearbyReports({ lat, lng, radius }) {
    await Report.init();

    const reports = await Report.aggregate([
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [lng, lat] },
          distanceField: 'distanceMeters',
          maxDistance: radius,
          spherical: true,
          query: {
            status: { $in: [REPORT_STATUSES.OPEN, REPORT_STATUSES.IN_PROGRESS] },
          },
        },
      },
      { $limit: NEARBY_MAX_RESULTS },
      {
        $project: {
          issueType: 1,
          severity: 1,
          status: 1,
          areaName: 1,
          location: 1,
          createdAt: 1,
          distanceMeters: { $round: ['$distanceMeters', 1] },
        },
      },
    ]);

    return reports;
  },

  async listReports(query) {
    const filter = buildFilter(query);

    if (query.bbox) {
      const [minLng, minLat, maxLng, maxLat] = parseBbox(query.bbox);
      filter.location = {
        $geoWithin: {
          $box: [
            [minLng, minLat],
            [maxLng, maxLat],
          ],
        },
      };

      const reports = await Report.find(filter)
        .select('_id location.coordinates status severity issueType')
        .sort({ createdAt: -1 })
        .limit(MAP_BBOX_MAX_LIMIT)
        .lean();

      return {
        reports,
        meta: {
          count: reports.length,
          limit: MAP_BBOX_MAX_LIMIT,
          capped: reports.length === MAP_BBOX_MAX_LIMIT,
        },
      };
    }

    const { page, limit } = query;
    const skip = (page - 1) * limit;

    const [reports, total] = await Promise.all([
      Report.find(filter)
        .populate('submittedBy', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Report.countDocuments(filter),
    ]);

    return {
      reports,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  async getReportById(id) {
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError(400, 'INVALID_ID', 'Invalid report identifier');
    }

    const report = await Report.findById(id).populate('submittedBy', 'name').lean();
    if (!report) {
      throw new AppError(404, 'REPORT_NOT_FOUND', 'Report not found');
    }

    return report;
  },

  async getReportStats({ area } = {}) {
    const matchFilter = buildFilter({ area });
    const now = new Date();
    const startOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

    const pipeline = [];
    if (Object.keys(matchFilter).length > 0) {
      pipeline.push({ $match: matchFilter });
    }

    pipeline.push({
      $facet: {
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        topAreas: [
          { $match: { areaName: { $nin: [null, ''] } } },
          { $group: { _id: '$areaName', count: { $sum: 1 } } },
          { $sort: { count: -1, _id: 1 } },
          { $limit: 5 },
          { $project: { _id: 0, areaName: '$_id', count: 1 } },
        ],
        thisMonth: [{ $match: { createdAt: { $gte: startOfMonth } } }, { $count: 'count' }],
        total: [{ $count: 'count' }],
      },
    });

    const [facetResult] = await Report.aggregate(pipeline);

    const countsByStatus = {
      [REPORT_STATUSES.OPEN]: 0,
      [REPORT_STATUSES.IN_PROGRESS]: 0,
      [REPORT_STATUSES.RESOLVED]: 0,
    };

    for (const entry of facetResult?.byStatus || []) {
      if (entry._id in countsByStatus) {
        countsByStatus[entry._id] = entry.count;
      }
    }

    return {
      total: facetResult?.total?.[0]?.count || 0,
      thisMonth: facetResult?.thisMonth?.[0]?.count || 0,
      countsByStatus,
      topAreas: facetResult?.topAreas || [],
    };
  },

  async updateReportStatus(id, { status, completionPhotoUrl }) {
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError(400, 'INVALID_ID', 'Invalid report identifier');
    }

    const report = await Report.findById(id);
    if (!report) {
      throw new AppError(404, 'REPORT_NOT_FOUND', 'Report not found');
    }

    if (completionPhotoUrl) {
      const verifiedAsset = await uploadService.verifyAsset(
        completionPhotoUrl,
        UPLOAD_FOLDERS.COMPLETION
      );
      report.completionPhotoUrl = verifiedAsset.secureUrl;
    }

    report.status = status;
    report.resolvedAt = status === REPORT_STATUSES.RESOLVED ? new Date() : null;

    await report.save();
    return report.populate('submittedBy', 'name');
  },

  async deleteReport(id) {
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError(400, 'INVALID_ID', 'Invalid report identifier');
    }

    const deleted = await Report.findByIdAndDelete(id).lean();
    if (!deleted) {
      throw new AppError(404, 'REPORT_NOT_FOUND', 'Report not found');
    }

    return { deletedId: id };
  },

  async upvoteReport(id, userId) {
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError(400, 'INVALID_ID', 'Invalid report identifier');
    }

    const existing = await Report.findById(id).select('submittedBy').lean();
    if (!existing) {
      throw new AppError(404, 'REPORT_NOT_FOUND', 'Report not found');
    }

    if (existing.submittedBy.toString() === userId) {
      throw new AppError(403, 'SELF_UPVOTE_FORBIDDEN', 'You cannot upvote your own report');
    }

    // $addToSet ensures atomic idempotency so one citizen can upvote a report at most once
    const updated = await Report.findByIdAndUpdate(
      id,
      { $addToSet: { upvotes: userId } },
      { new: true }
    )
      .select('upvotes')
      .lean();

    const upvotes = (updated?.upvotes || []).map((uid) => uid.toString());
    return {
      reportId: id,
      upvoteCount: upvotes.length,
      upvoted: true,
      upvotes,
    };
  },
};

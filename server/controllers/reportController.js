import { connectDb } from '../config/db.js';
import { reportService } from '../services/reportService.js';

export async function createReport(req, res, next) {
  try {
    await connectDb();
    const report = await reportService.createReport({
      ...req.body,
      userId: req.user.id,
    });
    return res.status(201).json({ report });
  } catch (err) {
    return next(err);
  }
}

export async function getNearbyReports(req, res, next) {
  try {
    await connectDb();
    const reports = await reportService.findNearbyReports(req.validatedQuery);
    return res.status(200).json({ reports });
  } catch (err) {
    return next(err);
  }
}

export async function listReports(req, res, next) {
  try {
    await connectDb();
    const result = await reportService.listReports(req.validatedQuery);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

export async function getReportById(req, res, next) {
  try {
    await connectDb();
    const report = await reportService.getReportById(req.params.id);
    return res.status(200).json({ report });
  } catch (err) {
    return next(err);
  }
}

export async function getStats(req, res, next) {
  try {
    await connectDb();
    const stats = await reportService.getReportStats(req.validatedQuery);
    return res.status(200).json({ stats });
  } catch (err) {
    return next(err);
  }
}

export async function updateStatus(req, res, next) {
  try {
    await connectDb();
    const report = await reportService.updateReportStatus(req.params.id, req.body);
    return res.status(200).json({ report });
  } catch (err) {
    return next(err);
  }
}

export async function deleteReport(req, res, next) {
  try {
    await connectDb();
    const result = await reportService.deleteReport(req.params.id);
    return res.status(200).json({ ok: true, ...result });
  } catch (err) {
    return next(err);
  }
}

export async function upvoteReport(req, res, next) {
  try {
    await connectDb();
    const result = await reportService.upvoteReport(req.params.id, req.user.id);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

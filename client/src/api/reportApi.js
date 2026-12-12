import { apiFetch } from './client.js';

function appendFilterParams(params, filters = {}) {
  if (filters.status) params.set('status', filters.status);
  if (filters.issueType) params.set('issueType', filters.issueType);
  if (filters.severity) params.set('severity', filters.severity);
  if (filters.area?.trim()) params.set('area', filters.area.trim());
}

export function fetchBboxReports(bbox, filters = {}) {
  const params = new URLSearchParams({ bbox });
  appendFilterParams(params, filters);
  return apiFetch(`/api/reports?${params.toString()}`, { method: 'GET' });
}

export function fetchReportsList({ page = 1, limit = 20, ...filters } = {}) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  appendFilterParams(params, filters);
  return apiFetch(`/api/reports?${params.toString()}`, { method: 'GET' });
}

export function fetchNearbyReports({ lat, lng, radius = 25 }) {
  const params = new URLSearchParams({
    lat: String(lat),
    lng: String(lng),
    radius: String(radius),
  });
  return apiFetch(`/api/reports/nearby?${params.toString()}`, { method: 'GET' });
}

export function createReport(payload) {
  return apiFetch('/api/reports', {
    method: 'POST',
    body: payload,
  });
}

export function fetchReportById(id) {
  return apiFetch(`/api/reports/${encodeURIComponent(id)}`, { method: 'GET' });
}

export function fetchReportStats({ area } = {}) {
  const params = new URLSearchParams();
  if (area?.trim()) params.set('area', area.trim());
  const qs = params.toString();
  return apiFetch(`/api/reports/stats${qs ? `?${qs}` : ''}`, { method: 'GET' });
}

export function updateReportStatus(id, payload) {
  return apiFetch(`/api/reports/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: payload,
  });
}

export function deleteReport(id) {
  return apiFetch(`/api/reports/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function upvoteReport(id) {
  return apiFetch(`/api/reports/${encodeURIComponent(id)}/upvote`, {
    method: 'POST',
  });
}

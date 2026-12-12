import { apiFetch } from './client.js';

export function fetchBboxReports(bbox) {
  const params = new URLSearchParams({ bbox });
  return apiFetch(`/api/reports?${params.toString()}`, { method: 'GET' });
}

export function fetchReportsList({ page = 1, limit = 20 } = {}) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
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

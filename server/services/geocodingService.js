import { GEOCODE_CACHE_TTL_MS, NOMINATIM_TIMEOUT_MS } from '../config/constants.js';
import { getEnv } from '../config/env.js';
import { GeocodeCache } from '../models/GeocodeCache.js';

function buildCacheKey(lat, lng) {
  return `${lat.toFixed(4)},${lng.toFixed(4)}`;
}

function extractAreaAndCity(address = {}) {
  const areaName =
    address.suburb ||
    address.neighbourhood ||
    address.quarter ||
    address.village ||
    address.town ||
    address.city_district ||
    address.road ||
    null;

  const city =
    address.city ||
    address.town ||
    address.municipality ||
    address.state_district ||
    address.county ||
    null;

  return { areaName, city };
}

export const geocodingService = {
  async reverseGeocode(lat, lng) {
    const key = buildCacheKey(lat, lng);
    const now = new Date();

    try {
      const cached = await GeocodeCache.findOne({ key, expireAt: { $gt: now } }).lean();
      if (cached) {
        return { areaName: cached.areaName ?? null, city: cached.city ?? null };
      }

      const { NOMINATIM_USER_AGENT, IS_TEST } = getEnv();
      const url = new URL('https://nominatim.openstreetmap.org/reverse');
      url.searchParams.set('format', 'jsonv2');
      url.searchParams.set('lat', String(lat));
      url.searchParams.set('lon', String(lng));
      url.searchParams.set('zoom', '16');
      url.searchParams.set('addressdetails', '1');

      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'User-Agent': NOMINATIM_USER_AGENT || 'PotholeMap/1.0',
        },
        signal: AbortSignal.timeout(NOMINATIM_TIMEOUT_MS),
      });

      if (!response.ok) {
        if (!IS_TEST) {
          console.warn(`Nominatim returned HTTP ${response.status}`);
        }
        return { areaName: null, city: null };
      }

      const payload = await response.json();
      const { areaName, city } = extractAreaAndCity(payload?.address || {});

      await GeocodeCache.findOneAndUpdate(
        { key },
        {
          key,
          areaName,
          city,
          expireAt: new Date(Date.now() + GEOCODE_CACHE_TTL_MS),
        },
        { upsert: true, new: true }
      );

      return { areaName, city };
    } catch (err) {
      // Geocoding failure or timeout must never block report creation (Q13)
      if (!getEnv().IS_TEST) {
        console.warn('Nominatim reverse geocoding failed:', err.message);
      }
      return { areaName: null, city: null };
    }
  },
};

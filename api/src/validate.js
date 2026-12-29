// Each function returns { value } when the input is good, or { errors } when it is not.

const SPECIES = ['dog', 'cat'];
const MAX_ID = 2147483647; // largest PostgreSQL integer
const DAY_MS = 24 * 60 * 60 * 1000;

function isNumberBetween(value, min, max) {
  return typeof value === 'number' && value >= min && value <= max;
}

function isHttpUrl(value) {
  if (typeof value !== 'string' || !URL.canParse(value)) return false;
  return ['http:', 'https:'].includes(new URL(value).protocol);
}

// Accepts "2026-12-28" or a full time with a zone, such as "2026-12-28T18:30:00+08:00".
function parseDate(value) {
  const pattern = /^(\d{4}-\d{2}-\d{2})(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2}))?$/;
  const match = typeof value === 'string' && value.match(pattern);
  if (!match) return null;
  // JavaScript turns 30 February into 2 March, so check that the day really exists.
  const day = new Date(match[1]);
  if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== match[1]) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function parseId(value) {
  const id = Number(value);
  return /^\d+$/.test(value) && id >= 1 && id <= MAX_ID ? id : null;
}

function parseReport(body) {
  const input = body && typeof body === 'object' ? body : {};
  const errors = [];

  if (!SPECIES.includes(input.species)) errors.push('species must be "dog" or "cat"');

  const description = typeof input.description === 'string' ? input.description.trim() : '';
  if (!description || description.length > 2000 || description.includes('\0')) {
    errors.push('description must be text of 1 to 2000 characters');
  }

  if (!isHttpUrl(input.photoUrl) || input.photoUrl.length > 2000) {
    errors.push('photoUrl must be an http or https link');
  }
  if (!isNumberBetween(input.latitude, -90, 90)) {
    errors.push('latitude must be a number from -90 to 90');
  }
  if (!isNumberBetween(input.longitude, -180, 180)) {
    errors.push('longitude must be a number from -180 to 180');
  }

  const lastSeenAt = parseDate(input.lastSeenAt);
  if (!lastSeenAt) {
    errors.push('lastSeenAt must be a date like 2026-12-28 or 2026-12-28T18:30:00+08:00');
  } else {
    // A plain date means midnight UTC, which can still be ahead of now
    // for a caller whose local day has already started.
    const allowedAhead = input.lastSeenAt.includes('T') ? 0 : DAY_MS;
    if (lastSeenAt.getTime() > Date.now() + allowedAhead) {
      errors.push('lastSeenAt cannot be in the future');
    }
  }

  if (errors.length) return { errors };
  return {
    value: {
      species: input.species,
      description,
      photoUrl: new URL(input.photoUrl).href,
      latitude: input.latitude,
      longitude: input.longitude,
      lastSeenAt,
    },
  };
}

// Query values arrive as text. Number('') is 0, so empty text must be refused.
function queryNumber(value, fallback) {
  if (value === undefined) return fallback;
  return typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
}

function parseNearbyQuery(query) {
  const errors = [];
  const latitude = queryNumber(query.lat, NaN);
  const longitude = queryNumber(query.lng, NaN);
  const radiusKm = queryNumber(query.radiusKm, 5);
  const status = query.status === undefined ? 'lost' : query.status;

  if (!isNumberBetween(latitude, -90, 90)) errors.push('lat must be a number from -90 to 90');
  if (!isNumberBetween(longitude, -180, 180)) errors.push('lng must be a number from -180 to 180');
  if (!isNumberBetween(radiusKm, 0.1, 500)) errors.push('radiusKm must be a number from 0.1 to 500');
  if (query.species !== undefined && !SPECIES.includes(query.species)) {
    errors.push('species must be "dog" or "cat"');
  }
  if (!['lost', 'found'].includes(status)) errors.push('status must be "lost" or "found"');

  if (errors.length) return { errors };
  return { value: { latitude, longitude, radiusKm, status, species: query.species } };
}

module.exports = { parseId, parseReport, parseNearbyQuery };

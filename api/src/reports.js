const express = require('express');
const { Prisma } = require('@prisma/client');
const prisma = require('./prisma');
const { parseId, parseReport, parseNearbyQuery } = require('./validate');

const router = express.Router();
const MAX_RESULTS = 100;

// Create a report.
router.post('/', async (req, res) => {
  const { value, errors } = parseReport(req.body);
  if (errors) return res.status(400).json({ errors });

  const report = await prisma.lostPetReport.create({ data: value });
  res.status(201).json(report);
});

// List reports near a point, nearest first.
router.get('/', async (req, res) => {
  const { value, errors } = parseNearbyQuery(req.query);
  if (errors) return res.status(400).json({ errors });
  const { latitude, longitude, radiusKm, status, species } = value;

  // Prisma has no distance filter, so this query is raw SQL. It uses the haversine
  // formula: the distance between two points on a sphere of radius 6371 km (the Earth).
  // Prisma.sql sends the ${...} values separately from the SQL, which prevents SQL injection.
  const speciesFilter = species
    ? Prisma.sql`AND "species" = ${species}::"Species"`
    : Prisma.empty;

  const reports = await prisma.$queryRaw`
    SELECT * FROM (
      SELECT *, 2 * 6371 * asin(least(1, sqrt(
        power(sin(radians("latitude" - ${latitude}::float8) / 2), 2) +
        cos(radians(${latitude}::float8)) * cos(radians("latitude")) *
        power(sin(radians("longitude" - ${longitude}::float8) / 2), 2)
      ))) AS "distanceKm"
      FROM "LostPetReport"
      WHERE "status" = ${status}::"ReportStatus" ${speciesFilter}
    ) AS nearby
    WHERE "distanceKm" <= ${radiusKm}::float8
    ORDER BY "distanceKm", "id"
    LIMIT ${MAX_RESULTS}
  `;

  res.json(reports.map((r) => ({ ...r, distanceKm: Math.round(r.distanceKm * 100) / 100 })));
});

// Get one report.
router.get('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ errors: ['id must be a positive whole number'] });

  const report = await prisma.lostPetReport.findUnique({ where: { id } });
  if (!report) return res.status(404).json({ errors: ['report not found'] });
  res.json(report);
});

// Mark a pet as found.
router.patch('/:id/found', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ errors: ['id must be a positive whole number'] });

  // Only a lost report is changed, so a second call keeps the first foundAt.
  await prisma.lostPetReport.updateMany({
    where: { id, status: 'lost' },
    data: { status: 'found', foundAt: new Date() },
  });

  const report = await prisma.lostPetReport.findUnique({ where: { id } });
  if (!report) return res.status(404).json({ errors: ['report not found'] });
  res.json(report);
});

module.exports = router;

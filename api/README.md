# PetFinder API

Backend for PetFinder, a project for dog and cat owners. This first version handles **lost-pet reports**: create a report, find reports near a place, and mark a pet as found.

Built with Express 5, Prisma 6 and PostgreSQL.

## Run it

You need Node.js 20 or newer and a running PostgreSQL.

1. Install the packages:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env`, then put your own PostgreSQL user and password in it. `.env` is ignored by git, so your password stays on your computer.

3. Create the tables. This also creates the `petfinder` database if it does not exist:

   ```bash
   npx prisma migrate dev
   ```

4. Start the server:

   ```bash
   npm start
   ```

The API is now on http://localhost:3000. `npm run dev` does the same and restarts when you change a file.

## Endpoints

| Method and path | What it does | Success |
| --- | --- | --- |
| `POST /reports` | Create a lost-pet report | 201 |
| `GET /reports?lat=&lng=` | List reports near a point, nearest first | 200 |
| `GET /reports/:id` | Get one report | 200 |
| `PATCH /reports/:id/found` | Mark the pet as found | 200 |

Bad input returns 400 and a missing report returns 404. Every error looks like `{ "errors": ["..."] }`.

### Create a report

```bash
curl -X POST http://localhost:3000/reports \
  -H "Content-Type: application/json" \
  -d '{
    "species": "dog",
    "description": "Brown dog with a red collar",
    "photoUrl": "https://example.com/dog.jpg",
    "latitude": 47.9189,
    "longitude": 106.9176,
    "lastSeenAt": "2026-12-28T18:30:00+08:00"
  }'
```

All fields are required. `species` is `dog` or `cat`. `lastSeenAt` is a date (`2026-12-28`) or a time with its zone, and cannot be in the future. `photoUrl` is a link to a photo that is already online; this version does not store photos.

### Find reports nearby

```bash
curl "http://localhost:3000/reports?lat=47.92&lng=106.92&radiusKm=10&species=dog"
```

| Parameter | Required | Meaning |
| --- | --- | --- |
| `lat`, `lng` | yes | The point to search around |
| `radiusKm` | no | 0.1 to 500, default 5 |
| `species` | no | `dog` or `cat`, default both |
| `status` | no | `lost` (default) or `found` |

Each result has a `distanceKm`. At most 100 reports are returned.

### Mark a pet as found

```bash
curl -X PATCH http://localhost:3000/reports/1/found
```

## Tests

Set `TEST_DATABASE_URL` in `.env` to a **separate** database, because the tests delete every report in it. Then run:

```bash
npm test
```

## Not included yet

- **Accounts.** Anyone who can reach the API can create a report or mark one as found, so add sign-in before putting it online.
- Owner contact details, photo upload and photo matching.
- Vaccine and feeding records.

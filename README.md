# Job board

A small job board for an insiderOne work sample. The jobs and companies are fictional.

## Requirements

- Node.js 20 or newer
- No third-party packages are required

## Run it

```sh
npm start
```

Open <http://localhost:3000> in your browser. Run the automated tests in a second terminal:

```sh
npm test
```

## What is included

- `server.js`: the HTTP server and JSON API.
- `lib/jobs.js`: reading, searching and finding jobs.
- `jobs.json`: the fictional job listings.
- `public/`: the job board page and browser-side behaviour.
- `test/`: automated tests using Node's built-in test runner.
- `saved-jobs.json`: created automatically when the first job is saved; stores saved job IDs on the server.

## Saved jobs feature

Each available job has a **Save job** button. Saved jobs appear in a separate section on the same page and can be removed with **Remove**. The saved list is loaded from the server on page load, so it survives browser refreshes and server restarts.

### API

- `GET /api/saved` — returns the full job objects for saved job IDs.
- `POST /api/saved` — accepts JSON `{ "jobId": "j1" }` and saves a known job. Repeated saves are idempotent: a job is stored once.
- `DELETE /api/saved/:jobId` — removes that job ID. Removing an ID that is not currently saved is safe and leaves the list unchanged.

Invalid or missing IDs return a clear JSON error. Unknown jobs return HTTP 404; malformed JSON or a missing `jobId` returns HTTP 400. The saved list is stored as a JSON array of job IDs in `saved-jobs.json`, with no database or external dependencies.

## Implementation decisions

I store job IDs rather than copying full job objects. The canonical job details remain in `jobs.json`, so saved entries cannot become stale copies if a listing changes. The GET endpoint joins those IDs back to the current job data. Writes are serialized to avoid overlapping save/remove requests losing updates, and the JSON file is replaced atomically after each update.

The browser uses the existing jobs endpoint and the new saved-jobs endpoints. DOM nodes and `textContent` are used for job data rather than inserting untrusted job text as HTML. The interface includes empty, loading and error messages and works on narrow screens.

## Tests

The test suite covers the original job loading/search behaviour and the saved-jobs API: empty list, saving, listing, duplicate prevention, invalid and unknown IDs, removal, repeat removal and persistence across a server restart. Tests use temporary JSON files and do not modify the developer's saved-jobs data.

## One decision and what I would do next

I chose to persist job IDs in a JSON file instead of storing duplicated job objects. This keeps one source of truth for job details while meeting the requirement that saved jobs survive reloads without adding a database. With more time, I would add a small persistence layer abstraction, stronger handling for concurrent processes, and browser-level end-to-end tests.

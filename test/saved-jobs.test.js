import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../server.js";

const resources = [];

afterEach(async () => {
  await Promise.all(resources.splice(0).map(async ({ server, directory }) => {
    if (server.listening) await new Promise((resolve) => server.close(resolve));
    await rm(directory, { recursive: true, force: true });
  }));
});

async function setup() {
  const directory = await mkdtemp(join(tmpdir(), "job-board-test-"));
  const savedJobsPath = join(directory, "saved-jobs.json");
  const server = createApp({ savedJobsPath });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;
  resources.push({ server, directory });
  return { baseUrl, savedJobsPath };
}

async function request(baseUrl, path, options) {
  const response = await fetch(`${baseUrl}${path}`, options);
  return { status: response.status, body: await response.json() };
}

test("GET /api/saved starts with an empty list", async () => {
  const { baseUrl } = await setup();
  assert.deepEqual(await request(baseUrl, "/api/saved"), { status: 200, body: [] });
});

test("POST saves a known job and GET returns its details", async () => {
  const { baseUrl } = await setup();
  const saved = await request(baseUrl, "/api/saved", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jobId: "j1" }),
  });
  assert.equal(saved.status, 200);
  assert.equal(saved.body.saved, true);
  assert.equal(saved.body.job.id, "j1");
  const listed = await request(baseUrl, "/api/saved");
  assert.deepEqual(listed.body.map((job) => job.id), ["j1"]);
});

test("saving the same job twice keeps only one copy", async () => {
  const { baseUrl } = await setup();
  const options = { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jobId: "j2" }) };
  await request(baseUrl, "/api/saved", options);
  await request(baseUrl, "/api/saved", options);
  const listed = await request(baseUrl, "/api/saved");
  assert.deepEqual(listed.body.map((job) => job.id), ["j2"]);
});

test("POST rejects missing, invalid and unknown job IDs clearly", async () => {
  const { baseUrl } = await setup();
  const missing = await request(baseUrl, "/api/saved", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
  assert.equal(missing.status, 400);
  assert.match(missing.body.error, /jobId/);
  const unknown = await request(baseUrl, "/api/saved", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jobId: "unknown" }) });
  assert.equal(unknown.status, 404);
  assert.match(unknown.body.error, /not found/i);
  const malformed = await request(baseUrl, "/api/saved", { method: "POST", headers: { "content-type": "application/json" }, body: "{" });
  assert.equal(malformed.status, 400);
});

test("DELETE removes a saved job and is safe to repeat", async () => {
  const { baseUrl } = await setup();
  await request(baseUrl, "/api/saved", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jobId: "j3" }) });
  const removed = await request(baseUrl, "/api/saved/j3", { method: "DELETE" });
  assert.equal(removed.status, 200);
  assert.equal(removed.body.removed, true);
  assert.deepEqual((await request(baseUrl, "/api/saved")).body, []);
  assert.equal((await request(baseUrl, "/api/saved/j3", { method: "DELETE" })).status, 200);
});

test("saved jobs persist in the JSON file", async () => {
  const { baseUrl, savedJobsPath } = await setup();
  await request(baseUrl, "/api/saved", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jobId: "j4" }) });
  assert.deepEqual(JSON.parse(await readFile(savedJobsPath, "utf8")), ["j4"]);
  const restartedServer = createApp({ savedJobsPath });
  await new Promise((resolve) => restartedServer.listen(0, "127.0.0.1", resolve));
  const address = restartedServer.address();
  const response = await request(`http://127.0.0.1:${address.port}`, "/api/saved");
  assert.deepEqual(response.body.map((job) => job.id), ["j4"]);
  resources.push({ server: restartedServer, directory: resources.at(-1).directory });
});

// A small job board: a JSON API and one page. Run with `npm start`.
import { createServer } from "node:http";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadJobs, searchJobs, findJob } from "./lib/jobs.js";

const PORT = Number(process.env.PORT ?? 3000);
const DEFAULT_SAVED_JOBS_PATH = fileURLToPath(new URL("./saved-jobs.json", import.meta.url));
const MAX_BODY_BYTES = 10_000;

function sendJson(res, status, body) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  res.end(JSON.stringify(body));
}

async function readJsonBody(req) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (Buffer.byteLength(raw) > MAX_BODY_BYTES) {
      const error = new Error("Request body is too large");
      error.status = 413;
      throw error;
    }
  }
  try {
    return JSON.parse(raw || "{}");
  } catch {
    const error = new Error("Request body must contain valid JSON");
    error.status = 400;
    throw error;
  }
}

async function readSavedIds(filePath) {
  try {
    const value = JSON.parse(await readFile(filePath, "utf8"));
    if (!Array.isArray(value) || !value.every((id) => typeof id === "string")) {
      throw new Error("Saved-jobs file has an invalid format");
    }
    return [...new Set(value)];
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

async function writeSavedIds(filePath, ids) {
  await mkdir(dirname(filePath), { recursive: true });
  const temporaryPath = `${filePath}.tmp`;
  await writeFile(temporaryPath, `${JSON.stringify(ids, null, 2)}\n`, "utf8");
  const { rename } = await import("node:fs/promises");
  await rename(temporaryPath, filePath);
}

export function createApp({ savedJobsPath = DEFAULT_SAVED_JOBS_PATH } = {}) {
  // Serialize writes so simultaneous save/remove requests cannot overwrite one another.
  let writeQueue = Promise.resolve();
  function updateSavedIds(update) {
    const operation = writeQueue.then(async () => {
      const current = await readSavedIds(savedJobsPath);
      const next = update(current);
      await writeSavedIds(savedJobsPath, next);
      return next;
    });
    writeQueue = operation.catch(() => {});
    return operation;
  }

  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");

      if (req.method === "GET" && url.pathname === "/api/jobs") {
        const jobs = await loadJobs();
        return sendJson(res, 200, searchJobs(jobs, url.searchParams.get("q")));
      }

      if (req.method === "GET" && url.pathname === "/api/saved") {
        const [jobs, savedIds] = await Promise.all([loadJobs(), readSavedIds(savedJobsPath)]);
        const savedSet = new Set(savedIds);
        return sendJson(res, 200, jobs.filter((job) => savedSet.has(job.id)));
      }

      if (req.method === "POST" && url.pathname === "/api/saved") {
        const body = await readJsonBody(req);
        if (!body || typeof body.jobId !== "string" || !body.jobId.trim()) {
          return sendJson(res, 400, { error: "A valid jobId is required" });
        }
        const jobs = await loadJobs();
        const job = findJob(jobs, body.jobId.trim());
        if (!job) return sendJson(res, 404, { error: `Job '${body.jobId}' was not found` });
        const savedIds = await updateSavedIds((ids) => ids.includes(job.id) ? ids : [...ids, job.id]);
        const savedSet = new Set(savedIds);
        return sendJson(res, 200, { saved: true, job, savedCount: savedSet.size });
      }

      const savedJobMatch = url.pathname.match(/^\/api\/saved\/([^/]+)$/);
      if (req.method === "DELETE" && savedJobMatch) {
        const jobId = decodeURIComponent(savedJobMatch[1]);
        const savedIds = await updateSavedIds((ids) => ids.filter((id) => id !== jobId));
        return sendJson(res, 200, { removed: true, jobId, savedCount: savedIds.length });
      }

      if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/app.js")) {
        const file = url.pathname === "/" ? "index.html" : "app.js";
        const type = file.endsWith(".html") ? "text/html" : "text/javascript";
        const body = await readFile(new URL(`./public/${file}`, import.meta.url));
        res.writeHead(200, { "content-type": `${type}; charset=utf-8` });
        return res.end(body);
      }

      return sendJson(res, 404, { error: "Not found" });
    } catch (err) {
      if (err.status) return sendJson(res, err.status, { error: err.message });
      console.error(err);
      return sendJson(res, 500, { error: "Something went wrong" });
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createApp().listen(PORT, () => console.log(`Job board on http://localhost:${PORT}`));
}

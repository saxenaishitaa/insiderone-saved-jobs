const jobsList = document.getElementById("jobs");
const savedList = document.getElementById("saved-jobs");
const search = document.getElementById("search");
const jobsStatus = document.getElementById("jobs-status");
const savedStatus = document.getElementById("saved-status");
const savedCount = document.getElementById("saved-count");

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { ...(options.body ? { "content-type": "application/json" } : {}), ...options.headers },
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}

function makeJobCard(job, { saved = false, onClick, disabled = false } = {}) {
  const item = document.createElement("li");
  const card = document.createElement("article");
  card.className = "job-card";
  const info = document.createElement("div");
  info.className = "job-info";
  const title = document.createElement("p");
  title.className = "job-title";
  title.textContent = job.title;
  const meta = document.createElement("p");
  meta.className = "job-meta";
  meta.textContent = `${job.company} · ${job.location} · ₹${Number(job.stipend).toLocaleString("en-IN")} / month`;
  info.append(title, meta);
  const button = document.createElement("button");
  button.type = "button";
  button.className = saved ? "remove" : "";
  button.textContent = saved ? "Remove" : "Save job";
  button.disabled = disabled;
  button.addEventListener("click", () => onClick(job, button));
  card.append(info, button);
  item.append(card);
  return item;
}

function showEmpty(list, message) {
  const item = document.createElement("li");
  item.className = "empty";
  item.textContent = message;
  list.append(item);
}

async function loadAvailableJobs(query = "") {
  jobsStatus.textContent = "Loading jobs…";
  jobsStatus.className = "status";
  try {
    const jobs = await api(`/api/jobs?q=${encodeURIComponent(query)}`);
    jobsList.replaceChildren();
    if (jobs.length === 0) showEmpty(jobsList, "No jobs match your search.");
    for (const job of jobs) {
      jobsList.append(makeJobCard(job, { onClick: saveJob }));
    }
    jobsStatus.textContent = `${jobs.length} job${jobs.length === 1 ? "" : "s"} found.`;
  } catch (error) {
    jobsStatus.textContent = error.message;
    jobsStatus.className = "status error";
  }
}

async function loadSavedJobs() {
  savedStatus.textContent = "Loading saved jobs…";
  savedStatus.className = "status";
  try {
    const jobs = await api("/api/saved");
    savedList.replaceChildren();
    savedCount.textContent = `(${jobs.length})`;
    if (jobs.length === 0) showEmpty(savedList, "You haven't saved any jobs yet.");
    for (const job of jobs) {
      savedList.append(makeJobCard(job, { saved: true, onClick: removeJob }));
    }
    savedStatus.textContent = "";
  } catch (error) {
    savedStatus.textContent = error.message;
    savedStatus.className = "status error";
  }
}

async function saveJob(job, button) {
  button.disabled = true;
  try {
    await api("/api/saved", { method: "POST", body: JSON.stringify({ jobId: job.id }) });
    await loadSavedJobs();
    jobsStatus.textContent = `${job.title} saved.`;
    jobsStatus.className = "status";
  } catch (error) {
    jobsStatus.textContent = error.message;
    jobsStatus.className = "status error";
    button.disabled = false;
  }
}

async function removeJob(job, button) {
  button.disabled = true;
  try {
    await api(`/api/saved/${encodeURIComponent(job.id)}`, { method: "DELETE" });
    await loadSavedJobs();
  } catch (error) {
    savedStatus.textContent = error.message;
    savedStatus.className = "status error";
    button.disabled = false;
  }
}

let searchTimer;
search.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => loadAvailableJobs(search.value), 150);
});

await Promise.all([loadAvailableJobs(), loadSavedJobs()]);

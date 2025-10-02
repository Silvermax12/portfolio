/*
  Silvermax Portfolio Script
  - Fetch projects from GitHub and render cards
  - Smooth navigation and mobile menu
  - Contact form validation (client-side only)
*/

// ---------- Config ----------
const REPO_OWNER = "Silvermax12";
const REPO_NAME = "frontend_projects";
const API_BASE = "https://api.github.com";
const REPO_CONTENTS_URL = `${API_BASE}/repos/${REPO_OWNER}/${REPO_NAME}/contents`;
const REPO_PAGES_URL = `${API_BASE}/repos/${REPO_OWNER}/${REPO_NAME}/pages`;

// ---------- Utilities ----------
function toTitleCase(text) {
  return text
    .replace(/[-_]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (m) => m.toUpperCase());
}

function truncate(text, max = 160) {
  if (!text) return "";
  const t = text.replace(/\r/g, "").replace(/\n+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}

async function getJson(url) {
  const res = await fetch(url, { headers: { "Accept": "application/vnd.github+json" } });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

async function getText(url) {
  const res = await fetch(url);
  if (!res.ok) return null;
  return res.text();
}

// Attempt to detect if GitHub Pages is enabled for the repo
async function getPagesBaseUrl() {
  try {
    const data = await getJson(REPO_PAGES_URL);
    return data.html_url?.replace(/\/$/, "") || null;
  } catch (e) {
    return null;
  }
}

// List project directories from repo root and optional /projects (incl. nested under javascript-apps)
async function listProjectPaths() {
  const seen = new Set();
  const paths = [];
  const add = (p) => { if (!seen.has(p)) { seen.add(p); paths.push(p); } };

  // 1) Root-level directories (e.g., todo-app, stats-preview-card, ...)
  try {
    const rootItems = await getJson(`${REPO_CONTENTS_URL}`);
    for (const item of rootItems) {
      if (item.type === "dir") add(item.name);
    }
  } catch (_) {}

  // 2) /projects directory if present
  try {
    const items = await getJson(`${REPO_CONTENTS_URL}/projects`);
    for (const item of items) {
      if (item.type !== "dir") continue;
      if (item.name === "javascript-apps") {
        try {
          const sub = await getJson(`${REPO_CONTENTS_URL}/projects/javascript-apps`);
          for (const child of sub) {
            if (child.type === "dir") add(`projects/javascript-apps/${child.name}`);
          }
        } catch (_) {}
      } else {
        add(`projects/${item.name}`);
      }
    }
  } catch (_) {}

  return paths;
}

// Try to read README.md for short description
async function getProjectDescription(path) {
  const raw = `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/main/${path}/README.md`;
  const txt = await getText(raw);
  if (!txt) return null;
  // Grab first non-empty line that does not start with a heading marker
  const lines = txt.split(/\n/).map((l) => l.trim()).filter(Boolean);
  for (const line of lines) {
    if (!line.startsWith("#")) return truncate(line, 180);
  }
  return null;
}

function createProjectCard({ title, description, codeUrl, demoUrl, demoAvailable }) {
  const card = document.createElement("article");
  card.className = "card";

  const h3 = document.createElement("h3");
  h3.textContent = title;
  card.appendChild(h3);

  const p = document.createElement("p");
  p.textContent = description || "A frontend project built with HTML, CSS, and JavaScript.";
  card.appendChild(p);

  const actions = document.createElement("div");
  actions.className = "actions";

  const codeBtn = document.createElement("a");
  codeBtn.className = "btn btn-ghost";
  codeBtn.href = codeUrl;
  codeBtn.target = "_blank";
  codeBtn.rel = "noopener";
  codeBtn.textContent = "View Code";

  const demoBtn = document.createElement("a");
  demoBtn.className = "btn btn-primary";
  demoBtn.textContent = "Live Demo";
  if (demoAvailable && demoUrl) {
    demoBtn.href = demoUrl;
    demoBtn.target = "_blank";
    demoBtn.rel = "noopener";
  } else {
    demoBtn.href = "#";
    demoBtn.setAttribute("aria-disabled", "true");
  }

  actions.appendChild(codeBtn);
  actions.appendChild(demoBtn);
  card.appendChild(actions);
  return card;
}

async function renderProjects() {
  const grid = document.getElementById("projects-grid");
  if (!grid) return;

  // Clear skeletons
  grid.innerHTML = "";

  const [paths, pagesBase] = await Promise.all([
    listProjectPaths(),
    getPagesBaseUrl()
  ]);

  if (!paths.length) {
    const msg = document.createElement("p");
    msg.textContent = "Could not load projects from GitHub right now. Please try again later.";
    msg.className = "section-subtitle";
    grid.appendChild(msg);
    return;
  }

  for (const path of paths) {
    const leaf = path.split("/").pop();
    const title = toTitleCase(leaf);
    const codeUrl = `https://github.com/${REPO_OWNER}/${REPO_NAME}/tree/main/${path}`;
    const demoUrl = pagesBase ? `${pagesBase}/${path}/` : null;
    const [description] = await Promise.all([
      getProjectDescription(path)
    ]);

    const card = createProjectCard({
      title,
      description,
      codeUrl,
      demoUrl,
      demoAvailable: Boolean(pagesBase)
    });
    grid.appendChild(card);
  }
}

// ---------- Navigation & Form ----------
function setupNav() {
  const btn = document.querySelector(".nav-toggle");
  const list = document.getElementById("nav-list");
  if (!btn || !list) return;
  btn.addEventListener("click", () => {
    const open = list.classList.toggle("open");
    btn.setAttribute("aria-expanded", String(open));
  });
  list.querySelectorAll("a[href^='#']").forEach((a) => {
    a.addEventListener("click", () => {
      list.classList.remove("open");
      btn.setAttribute("aria-expanded", "false");
    });
  });
}

function setupForm() {
  const form = document.getElementById("contact-form");
  const status = document.getElementById("form-status");
  if (!form) return;

  function showError(id, message) {
    const el = document.querySelector(`.error[data-for='${id}']`);
    if (el) el.textContent = message || "";
  }

  function validateEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).toLowerCase());
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    status.textContent = "";
    status.className = "form-status";

    const name = form.name.value.trim();
    const email = form.email.value.trim();
    const message = form.message.value.trim();

    let ok = true;
    if (!name) { showError("name", "Please enter your name."); ok = false; } else { showError("name", ""); }
    if (!email) { showError("email", "Please enter your email."); ok = false; }
    else if (!validateEmail(email)) { showError("email", "Please enter a valid email."); ok = false; } else { showError("email", ""); }
    if (!message) { showError("message", "Please enter a message."); ok = false; } else { showError("message", ""); }

    if (!ok) { status.textContent = "Please fix the errors above."; status.classList.add("error"); return; }

    // No backend – simulate a successful send
    setTimeout(() => {
      status.textContent = "Thanks! Your message has been validated locally.";
      status.classList.add("success");
      form.reset();
    }, 400);
  });
}

function setYear() {
  const el = document.getElementById("year");
  if (el) el.textContent = String(new Date().getFullYear());
}

// ---------- Init ----------
document.addEventListener("DOMContentLoaded", () => {
  setupNav();
  setYear();
  renderProjects();
  setupForm();
});



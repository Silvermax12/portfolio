/*
  Silvermax Portfolio Script
  - Fetch projects from GitHub and render cards
  - Smooth navigation and mobile menu
  - Contact form validation (client-side only)
*/

// ---------- Config ----------
const REPO_OWNER = "Silvermax12";
const REPOS = ["frontend_projects", "frontend-projects-2"];
const API_BASE = "https://api.github.com";

// Prefer these external live demos when available (over GitHub Pages)
const EXTERNAL_DEMOS = {
  "calculator": "https://frontend-projects-gules.vercel.app/",
  "interactive-rating": "https://frontend-projects-mztr.vercel.app/",
  "music-player": "https://frontend-projects-z1o2.vercel.app/",
  "order-summary": "https://frontend-projects-jqmk.vercel.app/",
  "qr-code-component": "https://frontend-projects-ks6e.vercel.app/",
  "quiz-app": "https://frontend-projects-ypii.vercel.app/",
  "single-price-grid": "https://frontend-projects-ikc3.vercel.app/",
  "stats-preview-card": "https://frontend-projects-nf6r.vercel.app/",
  "todo-app": "https://frontend-projects-8xst.vercel.app/",
  "Double Portion Cafeteria E-commerce website": "https://double-portion-cafeteria-e-commerce-omega.vercel.app/",
  "movie-search": "https://frontend-projects-l97x.vercel.app/",
  "expense-tracker": "https://expensetracker-woad-two.vercel.app/"
};

// Project descriptions for consistent presentation
const PROJECT_DESCRIPTIONS = {
  "calculator": "Modern calculator with scientific functions and responsive design.",
  "interactive-rating": "Frontend Mentor challenge: Interactive rating component with smooth animations and state management.",
  "music-player": "Full-featured music player with playlist management and audio controls.",
  "order-summary": "Clean order summary component with payment flow and responsive design.",
  "qr-code-component": "Frontend Mentor challenge: QR code component with modern styling.",
  "quiz-app": "Interactive quiz application with multiple categories and scoring system.",
  "single-price-grid": "Frontend Mentor challenge: Pricing grid component with responsive layout.",
  "stats-preview-card": "Frontend Mentor challenge: Statistics preview card with modern design.",
  "time-tracking-dashboard": "Dashboard for tracking work hours across different activities with data visualization.",
  "todo-app": "Full-featured todo application with local storage and drag-and-drop functionality.",
  "Double Portion Cafeteria E-commerce website": "Full-stack e-commerce website built with HTML, CSS, JavaScript, and modern web technologies.",
  "movie-search": "React application for searching movies with modern UI and responsive design.",
  "expense-tracker": "React-based expense tracking application with data visualization.",
  "login-register": "User authentication system with login and registration forms.",
  "timer-stopwatch": "Dual-purpose timer and stopwatch application with clean interface.",
  "weather-app": "Weather forecasting application with location-based weather data.",
  "todo-list-app": "Todo list application with task management and persistence."
};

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

// Attempt to detect if GitHub Pages is enabled for any repo
async function getPagesBaseUrl() {
  for (const repo of REPOS) {
    try {
      const repoPagesUrl = `${API_BASE}/repos/${REPO_OWNER}/${repo}/pages`;
      const data = await getJson(repoPagesUrl);
      if (data.html_url) {
        return data.html_url.replace(/\/$/, "");
      }
    } catch (e) {
      // Continue to next repo
    }
  }
  return null;
}

// List project directories from all repos root and optional /projects (incl. nested under javascript-apps/react-apps)
async function listProjectPaths() {
  const seen = new Set();
  const paths = [];
  const add = (p, repo) => {
    const fullPath = repo ? `${repo}:${p}` : p;
    if (!seen.has(fullPath)) {
      seen.add(fullPath);
      paths.push({ path: p, repo: repo });
    }
  };

  // Check each repository
  for (const repo of REPOS) {
    // 1) Root-level directories (e.g., todo-app, stats-preview-card, ...)
    try {
      const rootItems = await getJson(`${API_BASE}/repos/${REPO_OWNER}/${repo}/contents`);
      for (const item of rootItems) {
        if (item.type === "dir") add(item.name, repo);
      }
    } catch (_) {}

    // 2) /projects directory if present
    try {
      const items = await getJson(`${API_BASE}/repos/${REPO_OWNER}/${repo}/contents/projects`);
      for (const item of items) {
        if (item.type !== "dir") continue;
        if (item.name === "javascript-apps" || item.name === "react-apps") {
          try {
            const sub = await getJson(`${API_BASE}/repos/${REPO_OWNER}/${repo}/contents/projects/${item.name}`);
            for (const child of sub) {
              if (child.type === "dir") add(`projects/${item.name}/${child.name}`, repo);
            }
          } catch (_) {}
        } else {
          add(`projects/${item.name}`, repo);
        }
      }
    } catch (_) {}
  }

  return paths;
}

// Get project description from predefined descriptions
function getProjectDescription(projectName) {
  return PROJECT_DESCRIPTIONS[projectName] || "A frontend project built with HTML, CSS, and JavaScript.";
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

// Show fallback projects directly in the grid
function showFallbackProjects(grid) {
  const fallbackProjects = [
    {
      title: "Double Portion Cafeteria E-commerce",
      description: getProjectDescription("Double Portion Cafeteria E-commerce website"),
      codeUrl: "https://github.com/Silvermax12/frontend_projects/tree/main/Double%20Portion%20Cafeteria%20E-commerce%20website",
      demoUrl: "https://double-portion-cafeteria-e-commerce-omega.vercel.app/",
      demoAvailable: true
    },
    {
      title: "Interactive Rating Component",
      description: getProjectDescription("interactive-rating"),
      codeUrl: "https://github.com/Silvermax12/frontend_projects/tree/main/projects/interactive-rating",
      demoUrl: "https://frontend-projects-mztr.vercel.app/",
      demoAvailable: true
    },
    {
      title: "Movie Search App",
      description: getProjectDescription("movie-search"),
      codeUrl: "https://github.com/Silvermax12/frontend_projects/tree/main/projects/react-apps/movie-search",
      demoUrl: "https://frontend-projects-l97x.vercel.app/",
      demoAvailable: true
    },
    {
      title: "Todo App",
      description: getProjectDescription("todo-app"),
      codeUrl: "https://github.com/Silvermax12/frontend_projects/tree/main/projects/todo-app",
      demoUrl: "https://frontend-projects-8xst.vercel.app/",
      demoAvailable: true
    },
    {
      title: "Calculator",
      description: getProjectDescription("calculator"),
      codeUrl: "https://github.com/Silvermax12/frontend_projects/tree/main/projects/javascript-apps/calculator",
      demoUrl: "https://frontend-projects-gules.vercel.app/",
      demoAvailable: true
    },
    {
      title: "Expense Tracker",
      description: getProjectDescription("expense-tracker"),
      codeUrl: "https://github.com/Silvermax12/frontend_projects/tree/main/projects/react-apps/expense-tracker",
      demoUrl: "https://expensetracker-woad-two.vercel.app/",
      demoAvailable: true
    }
  ];

  fallbackProjects.forEach(project => {
    const card = createProjectCard(project);
    grid.appendChild(card);
  });
}

async function renderProjects() {
  const grid = document.getElementById("projects-grid");
  if (!grid) return;

  // Clear skeletons
  grid.innerHTML = "";

  try {
    const [projectData, pagesBase] = await Promise.all([
      listProjectPaths(),
      getPagesBaseUrl()
    ]);

    if (!projectData.length) {
      // Show fallback projects directly
      showFallbackProjects(grid);
      return;
    }

    for (const { path, repo } of projectData) {
      const leaf = path.split("/").pop();
      const title = toTitleCase(leaf);
      const targetRepo = repo || REPOS[0];
      const codeUrl = `https://github.com/${REPO_OWNER}/${targetRepo}/tree/main/${path}`;
      const externalDemo = EXTERNAL_DEMOS[leaf] || null;
      const demoUrl = externalDemo || (pagesBase ? `${pagesBase}/${path}/` : null);
      const description = getProjectDescription(leaf);

      const card = createProjectCard({
        title,
        description,
        codeUrl,
        demoUrl,
        demoAvailable: Boolean(externalDemo || pagesBase)
      });
      grid.appendChild(card);
    }
  } catch (error) {
    console.error('Error loading projects:', error);
    // Show fallback projects directly
    showFallbackProjects(grid);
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

  form.addEventListener("submit", async (e) => {
    // Always prevent default form submission to avoid redirect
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

    if (!ok) {
      status.textContent = "Please fix the errors above.";
      status.classList.add("error");
      return;
    }

    // Show sending status
    status.textContent = "Sending message...";
    status.className = "form-status";

    try {
      const formData = new FormData(form);
      const response = await fetch(form.action, {
        method: 'POST',
        body: formData,
        headers: {
          'Accept': 'application/json'
        }
      });

      if (response.ok) {
        status.textContent = "Thanks! Your message has been sent successfully.";
        status.classList.add("success");
        form.reset();
      } else {
        throw new Error('Form submission failed');
      }
    } catch (error) {
      console.error('Error sending message:', error);
      status.textContent = "Sorry, there was an error sending your message. Please try again.";
      status.classList.add("error");
    }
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



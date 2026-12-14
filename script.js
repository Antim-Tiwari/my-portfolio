document.addEventListener("DOMContentLoaded", () => {
  const body = document.body;
  const themeToggle = document.querySelector(".theme-toggle");
  const menuToggle = document.querySelector(".menu-toggle");
  const mobileNav = document.querySelector("#mobile-nav");
  const commandBackdrop = document.querySelector("#commandBackdrop");
  const commandHint = document.querySelector(".command-hint");
  const commandLinks = document.querySelectorAll(".command-links a");
  const sections = document.querySelectorAll("main section[id]");
  const navLinks = document.querySelectorAll(".desktop-nav a, .mobile-nav a");
  const form = document.querySelector("#contactForm");
  const result = document.querySelector("#result");
  const submitButton = document.querySelector("#submitBtn");
  const githubRefresh = document.querySelector("#githubRefresh");
  const githubStatus = document.querySelector("#githubStatus");
  const githubRepoCount = document.querySelector("#githubRepoCount");
  const githubLanguageCount = document.querySelector("#githubLanguageCount");
  const githubStarsCount = document.querySelector("#githubStarsCount");
  const githubCodeSize = document.querySelector("#githubCodeSize");
  const githubFacts = document.querySelector("#githubFacts");

  document.querySelector("#year").textContent = new Date().getFullYear();

  const githubUsername = "Antim-Tiwari";
  const githubCacheKey = "github-stats-v2";
  const githubCacheTtlMs = 60 * 60 * 1000;
  const numberFormat = new Intl.NumberFormat();
  const dateTimeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
  let hasGitHubSnapshot = false;

  function formatSize(kb) {
    if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
    return `${numberFormat.format(kb)} KB`;
  }

  function createFactCard(icon, title, value, description, featured = false) {
    const item = document.createElement("article");
    item.className = featured ? "github-fact github-fact-featured" : "github-fact";
    item.innerHTML = `<div class="github-fact-heading"><span class="github-fact-icon" aria-hidden="true"></span><h4></h4></div><strong class="github-fact-value"></strong><p class="github-fact-description"></p>`;
    item.querySelector(".github-fact-icon").textContent = icon;
    item.querySelector("h4").textContent = title;
    item.querySelector(".github-fact-value").textContent = value;
    item.querySelector(".github-fact-description").textContent = description;
    return item;
  }

  function renderGitHubStats(stats) {
    githubRepoCount.textContent = numberFormat.format(stats.repoCount);
    githubLanguageCount.textContent = numberFormat.format(stats.languages.length);
    githubStarsCount.textContent = numberFormat.format(stats.stars);
    githubCodeSize.textContent = formatSize(stats.sizeKb);

    githubFacts.replaceChildren(
      createFactCard(
        "🗣️",
        "Primary stack",
        `${stats.languages.length} ${stats.languages.length === 1 ? "language" : "languages"}`,
        stats.languages.length ? `Built across ${stats.languages.join(", ")}.` : "No primary languages detected.",
        true
      ),
      createFactCard(
        "🚀",
        "Latest activity",
        stats.latestRepo || "—",
        stats.latestUpdated ? `Last pushed ${dateTimeFormat.format(new Date(stats.latestUpdated))}.` : "No recent pushes."
      ),
      createFactCard(
        "⭐",
        "Community",
        `${numberFormat.format(stats.stars)} ${stats.stars === 1 ? "star" : "stars"}`,
        `Across ${numberFormat.format(stats.repoCount)} original public repositories.`
      )
    );
  }

  async function refreshGitHubStats(forceRefresh = false) {
    if (githubRefresh.disabled) return;

    let cached = null;
    try {
      cached = JSON.parse(localStorage.getItem(githubCacheKey) || "null");
    } catch { /* ignore storage errors */ }

    if (cached && cached.stats && !hasGitHubSnapshot) {
      renderGitHubStats(cached.stats);
      hasGitHubSnapshot = true;
    }

    if (!forceRefresh && cached && cached.stats && (Date.now() - cached.updatedAt) < githubCacheTtlMs) {
      githubStatus.textContent = `Updated ${dateTimeFormat.format(new Date(cached.updatedAt))} · Cached snapshot (refreshes every 60 min).`;
      return;
    }

    githubRefresh.disabled = true;
    githubRefresh.setAttribute("aria-busy", "true");
    githubRefresh.querySelector("span").textContent = "…";
    githubStatus.textContent = "Loading public GitHub statistics…";

    try {
      const response = await fetch(
        `https://api.github.com/users/${encodeURIComponent(githubUsername)}/repos?type=owner&sort=updated&per_page=100`,
        { headers: { Accept: "application/vnd.github+json" } }
      );
      if (!response.ok) throw new Error(`GitHub API returned ${response.status}.`);

      const repos = (await response.json()).filter((repo) => !repo.fork);
      const languages = [...new Set(repos.map((r) => r.language).filter(Boolean))].sort((a, b) => a.localeCompare(b));
      const stats = {
        repoCount: repos.length,
        languages,
        stars: repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0),
        sizeKb: repos.reduce((sum, r) => sum + (r.size || 0), 0),
        latestRepo: repos[0]?.name || "",
        latestUpdated: repos[0]?.pushed_at || ""
      };

      renderGitHubStats(stats);
      hasGitHubSnapshot = true;
      try {
        localStorage.setItem(githubCacheKey, JSON.stringify({ updatedAt: Date.now(), stats }));
      } catch { /* ignore storage errors */ }
      githubStatus.textContent = `Updated ${dateTimeFormat.format(new Date())} · ${repos.length} public repositories.`;
    } catch (error) {
      console.error("Could not refresh GitHub statistics:", error);
      const detail = error instanceof Error ? error.message : "Request failed.";
      githubStatus.textContent = hasGitHubSnapshot
        ? `Refresh failed; showing cached snapshot. ${detail}`
        : `Could not load GitHub statistics. ${detail}`;
      if (!hasGitHubSnapshot) githubFacts.textContent = "Public statistics are unavailable until GitHub responds.";
    } finally {
      githubRefresh.disabled = false;
      githubRefresh.removeAttribute("aria-busy");
      githubRefresh.querySelector("span").textContent = "↻";
    }
  }

  githubRefresh.addEventListener("click", () => refreshGitHubStats(true));
  refreshGitHubStats(false);

  const savedTheme = localStorage.getItem("portfolio-theme");
  if (savedTheme === "dark") body.classList.add("theme-dark");
  updateThemeLabel();

  themeToggle.addEventListener("click", () => {
    body.classList.toggle("theme-dark");
    localStorage.setItem("portfolio-theme", body.classList.contains("theme-dark") ? "dark" : "light");
    updateThemeLabel();
  });

  function updateThemeLabel() {
    const isDark = body.classList.contains("theme-dark");
    themeToggle.setAttribute("aria-label", isDark ? "Switch to light theme" : "Switch to dark theme");
    themeToggle.title = isDark ? "Switch to light theme" : "Switch to dark theme";
  }

  menuToggle.addEventListener("click", () => {
    const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isExpanded));
    mobileNav.hidden = isExpanded;
  });

  mobileNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeMobileNav);
  });

  function closeMobileNav() {
    menuToggle.setAttribute("aria-expanded", "false");
    mobileNav.hidden = true;
  }

  let commandTrigger;
  function openCommandMenu() {
    commandTrigger = document.activeElement;
    commandBackdrop.hidden = false;
    commandLinks[0].focus();
  }

  function closeCommandMenu() {
    commandBackdrop.hidden = true;
    if (commandTrigger) commandTrigger.focus();
  }

  commandHint.addEventListener("click", openCommandMenu);
  commandBackdrop.addEventListener("click", (event) => {
    if (event.target === commandBackdrop) closeCommandMenu();
  });
  commandLinks.forEach((link) => {
    link.addEventListener("click", closeCommandMenu);
  });

  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (commandBackdrop.hidden) openCommandMenu();
      else closeCommandMenu();
    }

    if (event.key === "Escape" && !commandBackdrop.hidden) closeCommandMenu();
  });

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -45px 0px", threshold: 0.05 });

    document.querySelectorAll(".reveal").forEach((item) => revealObserver.observe(item));

    const activeSectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          navLinks.forEach((link) => {
            const isActive = link.getAttribute("href") === `#${entry.target.id}`;
            link.classList.toggle("active", isActive);
            if (isActive) link.setAttribute("aria-current", "location");
            else link.removeAttribute("aria-current");
          });
        }
      });
    }, { rootMargin: "-30% 0px -65% 0px", threshold: 0 });

    sections.forEach((section) => activeSectionObserver.observe(section));
  } else {
    document.querySelectorAll(".reveal").forEach((item) => item.classList.add("visible"));
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.checkValidity()) {
      form.reportValidity();
      result.textContent = "Please complete the required fields with a valid email address.";
      return;
    }

    submitButton.disabled = true;
    const originalLabel = submitButton.innerHTML;
    submitButton.textContent = "Sending…";
    result.textContent = "";

    try {
      const response = await fetch(form.action, {
        method: form.method,
        body: new FormData(form),
        headers: { Accept: "application/json" }
      });
      const payload = await response.json();

      if (!response.ok || payload.success !== true) {
        throw new Error(payload.message || `Message could not be sent (${response.status}).`);
      }

      result.textContent = "Message sent. Thanks for getting in touch!";
      form.reset();
    } catch (error) {
      console.error("Contact form submission failed:", error);
      result.textContent = error instanceof Error
        ? error.message
        : "A network error prevented your message from being sent. Please try again.";
    } finally {
      submitButton.disabled = false;
      submitButton.innerHTML = originalLabel;
    }
  });
});

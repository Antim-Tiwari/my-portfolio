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
  const githubCurrentLines = document.querySelector("#githubCurrentLines");
  const githubLinesAdded = document.querySelector("#githubLinesAdded");
  const githubLanguageCount = document.querySelector("#githubLanguageCount");
  const githubFacts = document.querySelector("#githubFacts");

  document.querySelector("#year").textContent = new Date().getFullYear();

  const numberFormat = new Intl.NumberFormat();
  const dateTimeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
  const formatMeters = (m) => m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${numberFormat.format(Math.round(m * 10) / 10)} m`;

  function factCard(icon, title, value, description, assumption, featured = false) {
    const el = document.createElement("article");
    el.className = featured ? "github-fact github-fact-featured" : "github-fact";
    el.innerHTML = `<div class="github-fact-heading"><span class="github-fact-icon" aria-hidden="true"></span><h4></h4></div><strong class="github-fact-value"></strong><p class="github-fact-description"></p><p class="github-fact-assumption"></p>`;
    el.querySelector(".github-fact-icon").textContent = icon;
    el.querySelector("h4").textContent = title;
    el.querySelector(".github-fact-value").textContent = value;
    el.querySelector(".github-fact-description").textContent = description;
    el.querySelector(".github-fact-assumption").textContent = assumption;
    return el;
  }

  function renderGitHubStats(stats) {
    const hasCurr = Number.isFinite(stats.currentLinesOfCode);
    const hasHist = Number.isFinite(stats.historicalLinesAdded);
    const languages = Array.isArray(stats.languages) ? stats.languages : [];
    const histMeters = hasHist ? stats.historicalLinesAdded / 100 : 0;
    const currMeters = hasCurr ? stats.currentLinesOfCode / 100 : 0;

    githubRepoCount.textContent = numberFormat.format(stats.repositories || 0);
    githubCurrentLines.textContent = hasCurr ? numberFormat.format(stats.currentLinesOfCode) : "—";
    githubLinesAdded.textContent = hasHist ? numberFormat.format(stats.historicalLinesAdded) : "—";
    githubLanguageCount.textContent = numberFormat.format(languages.length);

    githubFacts.replaceChildren(
      factCard("📚", "Your coding library", hasHist ? `${numberFormat.format(Math.ceil(stats.historicalLinesAdded / 50))} pages` : "Pending",
        hasHist ? `${numberFormat.format(stats.historicalLinesAdded)} historical added lines, laid out like a book.` : "Run the GitHub stats action to populate historical additions.",
        "50 lines per page · Historical additions from public default branches.", true),
      factCard("🌕", "To the Moon", hasHist ? `${formatMeters(histMeters)} of code` : "Pending",
        hasHist ? `At 1 cm per added line, your code strip would stretch ${formatMeters(histMeters)} toward the Moon.` : "Run the GitHub stats action to populate historical additions.",
        "1 line = 1 cm · Distance to the Moon ≈ 384,400 km."),
      factCard("🏙️", "Tower of Code", hasCurr ? `${formatMeters(currMeters)} tall` : "Pending",
        hasCurr ? `At 1 cm per source line, that’s about ${(currMeters / 330).toFixed(1)}× the Eiffel Tower’s height.` : "Run the GitHub stats action to populate current source lines.",
        "Current source lines only · Eiffel Tower ≈ 330 m."),
      factCard("🗣️", "Your code speaks", `${numberFormat.format(languages.length)} ${languages.length === 1 ? "language" : "languages"}`,
        languages.length ? `Primary languages: ${languages.join(", ")}.` : "No primary languages detected.",
        "GitHub lists one primary language per repository.")
    );
  }

  async function refreshGitHubStats(force = false) {
    if (githubRefresh.disabled) return;
    githubRefresh.disabled = true;
    githubRefresh.setAttribute("aria-busy", "true");
    githubRefresh.querySelector("span").textContent = "…";
    githubStatus.textContent = "Loading GitHub snapshot…";

    try {
      const res = await fetch("./github-stats.json", force ? { cache: "no-store" } : undefined);
      if (!res.ok) throw new Error(`Could not load github-stats.json (${res.status}).`);
      const stats = await res.json();
      renderGitHubStats(stats);
      githubStatus.textContent = stats.updatedAt
        ? `Updated ${dateTimeFormat.format(new Date(stats.updatedAt))} · ${stats.repositories} public repositories checked.`
        : `Snapshot ready · Push to GitHub to run the stats action.`;
    } catch (error) {
      console.error("Could not load GitHub statistics:", error);
      githubStatus.textContent = error instanceof Error ? error.message : "Could not load GitHub statistics.";
      githubFacts.textContent = "Public statistics are unavailable right now.";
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

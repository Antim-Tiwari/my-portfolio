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

  document.querySelector("#year").textContent = new Date().getFullYear();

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

(function () {
  window.SFAG_SITE_CLEANUP?.();
  const listeners = new AbortController();
  let scrollObserver;
  const { quizUrl, upcomingEvents, volunteers, topics } = window.SAG_CONFIG;

  function escapeHtml(value) {
    return String(value).replace(/[&<>"]/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;"
    })[character]);
  }

  function renderVolunteers() {
    const list = document.getElementById("vols");
    list.innerHTML = volunteers.map((volunteer) => `
      <div class="vol${volunteer[3] ? " lv" : ""}">
        <img src="${volunteer[2]}" alt="${escapeHtml(volunteer[0])}" loading="lazy" decoding="async">
        <h3>${escapeHtml(volunteer[0])}</h3>
        <span class="badge">${escapeHtml(volunteer[1])}</span>
      </div>
    `).join("");
  }

  function renderUpcomingEvents() {
    const list = document.getElementById("upcoming");
    if (!upcomingEvents.length) {
      list.innerHTML = `
        <div class="soon">
          <h3>Next event coming soon</h3>
          <p>No date is announced yet. Check back here, or call 9211627211 to hear about it first.</p>
        </div>`;
      return;
    }

    list.innerHTML = upcomingEvents.map((event) => `
      <div class="soon ev">
        <div class="upcoming-event">
          ${event.image ? `<img class="upcoming-event-poster" src="${escapeHtml(event.image)}" alt="${escapeHtml(event.imageAlt || event.title)}" loading="lazy" decoding="async">` : ""}
          <div class="upcoming-event-content">
            <h3>${escapeHtml(event.title)}</h3>
            <ul class="meta">
              <li><b>When:</b> ${escapeHtml(event.date)}</li>
              <li><b>Where:</b> ${escapeHtml(event.place)}</li>
              ${event.description ? `<li><b>Included:</b> ${escapeHtml(event.description)}</li>` : ""}
            </ul>
            ${event.link ? `<a class="btn" href="${escapeHtml(event.link)}" target="_blank" rel="noopener noreferrer">Register now</a>` : ""}
          </div>
        </div>
      </div>
    `).join("");
  }

  function configureQuizLinks() {
    const quizButton = document.getElementById("quizBtn");
    const navigationButton = document.getElementById("navQuiz");
    if (!quizUrl) {
      quizButton.textContent = "Quiz opens soon";
      quizButton.setAttribute("aria-disabled", "true");
      return;
    }

    [quizButton, navigationButton].forEach((link) => {
      link.href = quizUrl;
      if (quizUrl.startsWith("/")) {
        link.removeAttribute("target");
        link.removeAttribute("rel");
      } else {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      }
    });
  }

  function configureEventLink() {
    const eventLink = document.getElementById("navRegister");
    const upcomingEvent = upcomingEvents.find((event) => event.link);
    if (!upcomingEvent) {
      eventLink.textContent = "Explore events";
      eventLink.href = "#events";
      return;
    }

    eventLink.href = upcomingEvent.link;
    eventLink.target = "_blank";
    eventLink.rel = "noopener noreferrer";
    eventLink.setAttribute("aria-label", "Register for the next event (opens in a new tab)");
  }

  function initializeThemeToggle() {
    const root = document.documentElement;
    const toggle = document.getElementById("themeToggle");
    const icon = document.getElementById("themeIcon");
    const systemDark = matchMedia("(prefers-color-scheme: dark)");
    const isDark = root.dataset.theme === "dark" ||
      (root.dataset.theme !== "light" && systemDark.matches);

    function updateControl(dark) {
      toggle.setAttribute("aria-pressed", String(dark));
      toggle.setAttribute("aria-label", `Switch to ${dark ? "light" : "dark"} theme`);
      icon.textContent = dark ? "☀" : "☾";
    }

    updateControl(isDark);
    toggle.addEventListener("click", () => {
      const currentDark = root.dataset.theme
        ? root.dataset.theme === "dark"
        : systemDark.matches;
      root.dataset.theme = currentDark ? "light" : "dark";
      updateControl(!currentDark);
    }, { signal: listeners.signal });
  }

  function initializeMobileNavigation() {
    const toggle = document.getElementById("navToggle");
    const icon = document.getElementById("navIcon");
    const links = document.getElementById("navLinks");

    function closeMenu() {
      links.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open navigation menu");
      icon.textContent = "☰";
    }

    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") !== "true";
      links.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", `${open ? "Close" : "Open"} navigation menu`);
      icon.textContent = open ? "×" : "☰";
    }, { signal: listeners.signal });
    links.addEventListener("click", (event) => {
      if (event.target.closest("a")) closeMenu();
    }, { signal: listeners.signal });
    document.addEventListener("click", (event) => {
      if (
        toggle.getAttribute("aria-expanded") === "true" &&
        event.target instanceof Node &&
        !links.contains(event.target) &&
        !toggle.contains(event.target)
      ) {
        closeMenu();
      }
    }, { signal: listeners.signal });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        closeMenu();
        toggle.focus();
      }
    }, { signal: listeners.signal });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 1080) closeMenu();
    }, { signal: listeners.signal });
  }

  function initializeTopics() {
    const buttons = document.getElementById("topics");
    const description = document.getElementById("tdesc");

    Object.entries(topics).forEach(([name, text], index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = name;
      button.setAttribute("aria-pressed", "false");

      function selectTopic() {
        buttons.querySelectorAll("button").forEach((topicButton) => {
          topicButton.setAttribute("aria-pressed", String(topicButton === button));
        });
        description.textContent = text;
      }

      button.addEventListener("click", selectTopic, { signal: listeners.signal });
      button.addEventListener("mouseenter", selectTopic, { signal: listeners.signal });
      button.addEventListener("focus", selectTopic, { signal: listeners.signal });
      buttons.appendChild(button);
      if (index === 0) selectTopic();
    });
  }

  function initializeScrollAnimations() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    document.documentElement.classList.add("rv-on");
    const elements = document.querySelectorAll(
      "section:not(.hero) h2,.pills,.leadcard,.vols,.past,.studio,.quiz,.soon"
    );
    elements.forEach((element) => element.classList.add("rv"));

    scrollObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        scrollObserver.unobserve(entry.target);
      });
    }, { threshold: 0.08 });
    elements.forEach((element) => scrollObserver.observe(element));
  }

  renderVolunteers();
  renderUpcomingEvents();
  configureEventLink();
  configureQuizLinks();
  initializeThemeToggle();
  initializeMobileNavigation();
  initializeTopics();
  initializeScrollAnimations();

  const dropZone = document.getElementById("dz");
  ["dragenter", "dragover"].forEach((eventName) => {
    dropZone.addEventListener(eventName, () => dropZone.classList.add("over"), { signal: listeners.signal });
  });
  ["dragleave", "drop"].forEach((eventName) => {
    dropZone.addEventListener(eventName, () => dropZone.classList.remove("over"), { signal: listeners.signal });
  });

  window.SFAG_SITE_CLEANUP = () => {
    listeners.abort();
    scrollObserver?.disconnect();
    delete window.SFAG_SITE_CLEANUP;
  };
})();

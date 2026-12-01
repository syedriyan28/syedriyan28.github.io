(() => {
  const data = window.SITE_DATA;
  if (!data) return;

  const $ = (id) => document.getElementById(id);

  function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (typeof text === "string") el.textContent = text;
    return el;
  }

  function showToast(message) {
    const toast = $("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(showToast._timer);
    showToast._timer = window.setTimeout(() => {
      toast.classList.remove("show");
    }, 2400);
  }

  function initTheme() {
    const root = document.documentElement;
    const saved = localStorage.getItem("site-theme");
    const initialTheme = saved || "light";
    root.setAttribute("data-theme", initialTheme);

    const toggle = $("theme-toggle");
    if (toggle) {
      toggle.addEventListener("click", () => {
        const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        root.setAttribute("data-theme", next);
        localStorage.setItem("site-theme", next);
      });
    }
  }

  function initMenu() {
    const menuToggle = $("menu-toggle");
    const navLinks = $("nav-links");
    if (!menuToggle || !navLinks) return;

    menuToggle.addEventListener("click", () => {
      const open = navLinks.classList.toggle("is-open");
      menuToggle.setAttribute("aria-expanded", String(open));
    });

    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navLinks.classList.remove("is-open");
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  function setAvatar(containerId, imgId, initialsId) {
    const container = $(containerId);
    const img = $(imgId);
    const fallback = $(initialsId);
    if (fallback) fallback.textContent = data.initials;
    if (!container || !img) return;

    if (data.photoUrl) {
      img.src = data.photoUrl;
      img.alt = data.name;
      container.classList.add("has-photo");
      img.addEventListener("error", () => {
        container.classList.remove("has-photo");
      });
    } else {
      container.classList.remove("has-photo");
    }
  }

  function populateProfile() {
    setAvatar("brand-avatar", "brand-photo", "brand-initials");
    setAvatar("hero-avatar", "hero-photo", "hero-initials");
    setAvatar("card-avatar", "card-photo", "card-initials");

    $("brand-name").textContent = data.name;
    $("hero-availability").textContent = data.availability;
    $("hero-name").textContent = data.name;
    $("hero-headline").textContent = data.headline;

    const subtitleEl = $("hero-subtitle");
    subtitleEl.textContent = "";
    subtitleEl.append(document.createTextNode(`${data.role} at `));
    const strong = createEl("strong", "", data.affiliation);
    subtitleEl.appendChild(strong);

    $("card-name").textContent = data.name;
    $("card-role").textContent = `${data.role} · ${data.affiliation}`;

    const highlightsList = $("highlights-list");
    highlightsList.textContent = "";
    data.highlights.forEach((item) => {
      const wrapper = createEl("div", "highlight-item");
      wrapper.appendChild(createEl("dt", "", item.label));
      wrapper.appendChild(createEl("dd", "", item.value));
      highlightsList.appendChild(wrapper);
    });

    const aboutBox = $("about-paragraphs");
    aboutBox.textContent = "";
    data.about.forEach((paragraph) => {
      aboutBox.appendChild(createEl("p", "", paragraph));
    });

    const githubLinks = [$("card-github"), $("contact-github")];
    githubLinks.forEach((link) => {
      if (link) link.href = data.contact.github;
    });

    const linkedinLinks = [$("card-linkedin"), $("contact-linkedin")];
    linkedinLinks.forEach((link) => {
      if (link) link.href = data.contact.linkedin;
    });

    const resumeLink = $("card-resume");
    if (resumeLink) {
      resumeLink.href = data.contact.resumeUrl;
      if (data.contact.resumeUrl && !data.contact.resumeUrl.startsWith("#")) {
        resumeLink.target = "_blank";
        resumeLink.rel = "noopener noreferrer";
      }
    }

    const emailLink = $("contact-email-link");
    if (emailLink) {
      emailLink.href = `mailto:${data.contact.email}`;
      emailLink.textContent = data.contact.email;
    }

    const phoneLink = $("contact-phone-link");
    if (phoneLink && data.contact.phone) {
      phoneLink.href = `tel:${data.contact.phone.replace(/\s+/g, "")}`;
      phoneLink.textContent = data.contact.phone;
    }

    $("contact-location").textContent = data.location;
    $("footer-name").textContent = data.name;
    $("footer-year").textContent = String(new Date().getFullYear());
  }

  function renderCertifications() {
    const grid = $("certs-grid");
    if (!grid || !Array.isArray(data.certifications)) return;
    grid.textContent = "";
    data.certifications.forEach((cert) => {
      const card = createEl("article", "cert-card");
      card.appendChild(createEl("span", "cert-badge", "Certified"));
      card.appendChild(createEl("h3", "", cert.title));
      card.appendChild(createEl("p", "cert-focus", cert.focus));
      grid.appendChild(card);
    });
  }

  function renderSkills() {
    const grid = $("skills-grid");
    grid.textContent = "";
    data.skills.forEach((group) => {
      const card = createEl("article", "skill-card");
      card.appendChild(createEl("h3", "", group.category));
      const chips = createEl("div", "chip-list");
      group.items.forEach((skill) => {
        chips.appendChild(createEl("span", "chip", skill));
      });
      card.appendChild(chips);
      grid.appendChild(card);
    });
  }

  function renderProjects(activeCategory = "All") {
    const grid = $("projects-grid");
    grid.textContent = "";

    const filtered =
      activeCategory === "All"
        ? data.projects
        : data.projects.filter((project) => project.category === activeCategory);

    filtered.forEach((project) => {
      const card = createEl("article", "project-card");

      const top = createEl("div");
      const meta = createEl("div", "project-meta");
      meta.appendChild(createEl("span", "", project.category));
      meta.appendChild(createEl("span", "", project.year));
      top.appendChild(meta);
      top.appendChild(createEl("h3", "", project.title));
      top.appendChild(createEl("p", "", project.description));

      const footer = createEl("div", "project-footer");
      const tags = createEl("div", "chip-list");
      project.tags.forEach((tag) => {
        tags.appendChild(createEl("span", "chip", tag));
      });
      footer.appendChild(tags);

      const links = createEl("div", "project-links");
      if (project.liveUrl) {
        const live = createEl("a", "", "Live Preview");
        live.href = project.liveUrl;
        if (!project.liveUrl.startsWith("#")) {
          live.target = "_blank";
          live.rel = "noopener noreferrer";
        }
        links.appendChild(live);
      }
      if (project.repoUrl) {
        const repo = createEl("a", "", "Source Code");
        repo.href = project.repoUrl;
        if (!project.repoUrl.startsWith("#")) {
          repo.target = "_blank";
          repo.rel = "noopener noreferrer";
        }
        links.appendChild(repo);
      }
      footer.appendChild(links);

      card.appendChild(top);
      card.appendChild(footer);
      grid.appendChild(card);
    });
  }

  function initProjectFilters() {
    const filterGroup = $("project-filters");
    const categories = ["All", ...new Set(data.projects.map((p) => p.category))];
    filterGroup.textContent = "";

    categories.forEach((category, idx) => {
      const btn = createEl("button", idx === 0 ? "filter-btn is-active" : "filter-btn", category);
      btn.type = "button";
      btn.addEventListener("click", () => {
        filterGroup.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        renderProjects(category);
      });
      filterGroup.appendChild(btn);
    });

    renderProjects("All");
  }

  function renderExperience() {
    const timeline = $("experience-timeline");
    timeline.textContent = "";
    data.experience.forEach((item) => {
      const article = createEl("article", "timeline-item");
      const top = createEl("div", "timeline-top");
      top.appendChild(createEl("span", "timeline-period", item.period));
      top.appendChild(createEl("span", "timeline-location", item.location));

      article.appendChild(top);
      article.appendChild(createEl("h3", "", item.title));
      article.appendChild(createEl("p", "timeline-org", item.organization));
      article.appendChild(createEl("p", "timeline-summary", item.summary));
      timeline.appendChild(article);
    });
  }

  function renderEducation() {
    const timeline = $("education-timeline");
    if (!timeline || !Array.isArray(data.education)) return;
    timeline.textContent = "";
    data.education.forEach((item) => {
      const article = createEl("article", "timeline-item");
      const top = createEl("div", "timeline-top");
      top.appendChild(createEl("span", "timeline-period", item.period));
      top.appendChild(createEl("span", "timeline-location", item.location));

      article.appendChild(top);
      article.appendChild(createEl("h3", "", item.degree));
      article.appendChild(createEl("p", "timeline-org", item.institution));
      timeline.appendChild(article);
    });
  }

  function initCopyEmail() {
    const copyButtons = [$("copy-email-hero"), $("copy-email-contact")];
    copyButtons.forEach((btn) => {
      if (!btn) return;
      btn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(data.contact.email);
          showToast(`Copied ${data.contact.email}`);
        } catch {
          showToast(`Email: ${data.contact.email}`);
        }
      });
    });
  }

  function initContactForm() {
    const form = $("contact-form");
    if (!form) return;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = $("sender-name").value.trim();
      const subject = $("sender-subject").value.trim();
      const message = $("sender-message").value.trim();
      const body = `Hi ${data.shortName},\n\n${message}\n\nBest regards,\n${name}`;
      const mailtoUrl = `mailto:${encodeURIComponent(data.contact.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      window.location.href = mailtoUrl;
      showToast("Opening your email client...");
    });
  }

  initTheme();
  initMenu();
  populateProfile();
  renderSkills();
  renderCertifications();
  initProjectFilters();
  renderExperience();
  renderEducation();
  initCopyEmail();
  initContactForm();
})();

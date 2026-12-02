(() => {
  const store = window.SITE_STORE;
  let data = store ? store.normalizeData(window.SITE_DATA) : window.SITE_DATA;
  if (!data) return;

  let activeProjectCategory = "All";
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
    }, 2600);
  }

  function applyTheme(currentData, forceDefault = false) {
    const root = document.documentElement;
    const defaultTheme = currentData?.settings?.defaultTheme || "light";
    const manualTheme = localStorage.getItem("site-theme");
    const theme = forceDefault ? defaultTheme : manualTheme || defaultTheme;
    root.setAttribute("data-theme", theme);
    if (store) {
      store.applyAccentStyles(currentData);
    }
  }

  function initTheme() {
    applyTheme(data);
    const toggle = $("theme-toggle");
    if (toggle) {
      toggle.addEventListener("click", () => {
        const root = document.documentElement;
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
    if (fallback) fallback.textContent = data.initials || "";
    if (!container || !img) return;

    img.onerror = () => {
      container.classList.remove("has-photo");
    };

    if (data.photoUrl) {
      img.src = data.photoUrl;
      img.alt = data.name || "Profile photo";
      container.classList.add("has-photo");
    } else {
      img.removeAttribute("src");
      container.classList.remove("has-photo");
    }
  }

  function applySettings() {
    const settings = data.settings || {};
    const sections = settings.sections || {};

    // Document title
    document.title = `${data.name} — ${data.role}${data.affiliation ? ` | ${data.affiliation}` : ""}`;

    // Announcement banner
    const bar = $("announcement-bar");
    const barText = $("announcement-text");
    const barLink = $("announcement-link");
    if (bar && barText && barLink) {
      const hasAnnouncement = Boolean(settings.showAnnouncement && settings.announcementText);
      bar.hidden = !hasAnnouncement;
      if (hasAnnouncement) {
        barText.textContent = settings.announcementText;
        if (settings.announcementLinkText && settings.announcementLinkUrl) {
          barLink.hidden = false;
          barLink.textContent = settings.announcementLinkText;
          barLink.href = settings.announcementLinkUrl;
        } else {
          barLink.hidden = true;
        }
      }
    }

    // Hero status pill & profile card visibility
    const statusPill = $("hero-status-pill");
    if (statusPill) {
      statusPill.hidden = settings.showAvailability === false;
    }

    const profileCard = $("profile-card");
    const heroGrid = $("hero-grid");
    if (profileCard && heroGrid) {
      const showCard = settings.showProfileCard !== false;
      profileCard.hidden = !showCard;
      heroGrid.classList.toggle("is-single", !showCard);
    }

    // Section visibility, titles, kickers, and nav links
    const sectionMap = [
      { key: "about", sectionId: "about", navId: "nav-about", kickerId: "about-kicker", titleId: "about-title" },
      { key: "skills", sectionId: "skills", navId: "nav-skills", kickerId: "skills-kicker", titleId: "skills-title" },
      { key: "certifications", sectionId: "certifications", navId: "nav-certifications", kickerId: "certs-kicker", titleId: "certs-title" },
      { key: "experience", sectionId: "experience", navId: "nav-experience", kickerId: "experience-kicker", titleId: "experience-title" },
      { key: "projects", sectionId: "projects", navId: "nav-projects", kickerId: "projects-kicker", titleId: "projects-title" },
      { key: "contact", sectionId: "contact", navId: "nav-contact", kickerId: "contact-kicker", titleId: "contact-title" }
    ];

    sectionMap.forEach(({ key, sectionId, navId, kickerId, titleId }) => {
      const cfg = sections[key] || {};
      const visible = cfg.visible !== false;
      const sectionEl = $(sectionId);
      const navEl = $(navId);
      const kickerEl = $(kickerId);
      const titleEl = $(titleId);

      if (sectionEl) sectionEl.hidden = !visible;
      if (navEl) navEl.hidden = !visible;
      if (kickerEl && typeof cfg.kicker === "string") kickerEl.textContent = cfg.kicker;
      if (titleEl && typeof cfg.title === "string") titleEl.textContent = cfg.title;
    });

    const contactLeadEl = $("contact-lead");
    if (contactLeadEl && typeof settings.contactLead === "string") {
      contactLeadEl.textContent = settings.contactLead;
    }

    // Contact form incoming requests acceptance / rejection
    const acceptMessages = settings.acceptMessages !== false;
    const rejectedNotice = $("contact-rejected-notice");
    const rejectedText = $("contact-rejected-text");
    const formFields = $("contact-form-fields");
    const formHint = $("contact-form-hint");
    const contactForm = $("contact-form");

    if (rejectedNotice && formFields) {
      rejectedNotice.hidden = acceptMessages;
      formFields.hidden = !acceptMessages;
    }
    if (formHint) {
      formHint.hidden = !acceptMessages;
    }
    if (rejectedText) {
      rejectedText.textContent =
        settings.rejectMessageText || "Incoming message requests are currently closed and rejected.";
    }
    if (contactForm) {
      contactForm.querySelectorAll("input, textarea, button").forEach((el) => {
        el.disabled = !acceptMessages;
      });
    }

    const footerTagline = $("footer-tagline");
    if (footerTagline) {
      footerTagline.textContent =
        settings.footerText || `${data.role}${data.affiliation ? `, ${data.affiliation}` : ""}`;
    }
  }

  function populateProfile() {
    setAvatar("brand-avatar", "brand-photo", "brand-initials");
    setAvatar("hero-avatar", "hero-photo", "hero-initials");
    setAvatar("card-avatar", "card-photo", "card-initials");

    $("brand-name").textContent = data.name || "";
    $("hero-availability").textContent = data.availability || "";
    $("hero-name").textContent = data.name || "";
    $("hero-headline").textContent = data.headline || "";

    const subtitleEl = $("hero-subtitle");
    subtitleEl.textContent = "";
    if (data.affiliation) {
      subtitleEl.append(document.createTextNode(`${data.role || ""} at `));
      subtitleEl.appendChild(createEl("strong", "", data.affiliation));
    } else {
      subtitleEl.textContent = data.role || "";
    }

    $("card-name").textContent = data.name || "";
    $("card-role").textContent = data.affiliation ? `${data.role} · ${data.affiliation}` : data.role || "";

    const highlightsList = $("highlights-list");
    highlightsList.textContent = "";
    (data.highlights || []).forEach((item) => {
      const wrapper = createEl("div", "highlight-item");
      wrapper.appendChild(createEl("dt", "", item.label || ""));
      wrapper.appendChild(createEl("dd", "", item.value || ""));
      highlightsList.appendChild(wrapper);
    });

    const aboutBox = $("about-paragraphs");
    aboutBox.textContent = "";
    (data.about || []).forEach((paragraph) => {
      aboutBox.appendChild(createEl("p", "", paragraph));
    });

    const contact = data.contact || {};
    [$("card-github"), $("contact-github")].forEach((link) => {
      if (!link) return;
      link.hidden = !contact.github;
      if (contact.github) link.href = contact.github;
    });

    [$("card-linkedin"), $("contact-linkedin")].forEach((link) => {
      if (!link) return;
      link.hidden = !contact.linkedin;
      if (contact.linkedin) link.href = contact.linkedin;
    });

    const resumeLink = $("card-resume");
    if (resumeLink) {
      resumeLink.hidden = !contact.resumeUrl;
      if (contact.resumeUrl) {
        resumeLink.href = contact.resumeUrl;
        if (!contact.resumeUrl.startsWith("#")) {
          resumeLink.target = "_blank";
          resumeLink.rel = "noopener noreferrer";
        } else {
          resumeLink.removeAttribute("target");
          resumeLink.removeAttribute("rel");
        }
      }
    }

    const emailLink = $("contact-email-link");
    if (emailLink) {
      emailLink.href = `mailto:${contact.email || ""}`;
      emailLink.textContent = contact.email || "";
    }

    const phoneLink = $("contact-phone-link");
    if (phoneLink) {
      if (contact.phone) {
        phoneLink.hidden = false;
        phoneLink.href = `tel:${contact.phone.replace(/\s+/g, "")}`;
        phoneLink.textContent = contact.phone;
      } else {
        phoneLink.hidden = true;
      }
    }

    $("contact-location").textContent = data.location || "";
    $("footer-name").textContent = data.name || "";
    $("footer-year").textContent = String(new Date().getFullYear());
  }

  function renderCertifications() {
    const grid = $("certs-grid");
    if (!grid || !Array.isArray(data.certifications)) return;
    grid.textContent = "";
    data.certifications.forEach((cert) => {
      const card = createEl("article", "cert-card");
      card.appendChild(createEl("span", "cert-badge", cert.badge || "Certified"));
      card.appendChild(createEl("h3", "", cert.title || ""));
      card.appendChild(createEl("p", "cert-focus", cert.focus || ""));
      grid.appendChild(card);
    });
  }

  function renderSkills() {
    const grid = $("skills-grid");
    if (!grid) return;
    grid.textContent = "";
    (data.skills || []).forEach((group) => {
      const card = createEl("article", "skill-card");
      card.appendChild(createEl("h3", "", group.category || ""));
      const chips = createEl("div", "chip-list");
      (group.items || []).forEach((skill) => {
        chips.appendChild(createEl("span", "chip", skill));
      });
      card.appendChild(chips);
      grid.appendChild(card);
    });
  }

  function renderProjects(activeCategory = activeProjectCategory) {
    const grid = $("projects-grid");
    if (!grid) return;
    grid.textContent = "";

    const projects = data.projects || [];
    const filtered =
      activeCategory === "All"
        ? projects
        : projects.filter((project) => project.category === activeCategory);

    filtered.forEach((project) => {
      const card = createEl("article", "project-card");

      const top = createEl("div");
      const meta = createEl("div", "project-meta");
      meta.appendChild(createEl("span", "", project.category || ""));
      meta.appendChild(createEl("span", "", project.year || ""));
      top.appendChild(meta);
      top.appendChild(createEl("h3", "", project.title || ""));
      top.appendChild(createEl("p", "", project.description || ""));

      const footer = createEl("div", "project-footer");
      const tags = createEl("div", "chip-list");
      (project.tags || []).forEach((tag) => {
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
      if (links.childElementCount > 0) {
        footer.appendChild(links);
      }

      card.appendChild(top);
      card.appendChild(footer);
      grid.appendChild(card);
    });
  }

  function initProjectFilters() {
    const filterGroup = $("project-filters");
    if (!filterGroup) return;
    const categories = ["All", ...new Set((data.projects || []).map((p) => p.category).filter(Boolean))];
    if (!categories.includes(activeProjectCategory)) {
      activeProjectCategory = "All";
    }
    filterGroup.textContent = "";

    categories.forEach((category) => {
      const btn = createEl(
        "button",
        category === activeProjectCategory ? "filter-btn is-active" : "filter-btn",
        category
      );
      btn.type = "button";
      btn.addEventListener("click", () => {
        activeProjectCategory = category;
        filterGroup.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        renderProjects(category);
      });
      filterGroup.appendChild(btn);
    });

    renderProjects(activeProjectCategory);
  }

  function renderExperience() {
    const timeline = $("experience-timeline");
    if (!timeline) return;
    timeline.textContent = "";
    (data.experience || []).forEach((item) => {
      const article = createEl("article", "timeline-item");
      const top = createEl("div", "timeline-top");
      top.appendChild(createEl("span", "timeline-period", item.period || ""));
      top.appendChild(createEl("span", "timeline-location", item.location || ""));

      article.appendChild(top);
      article.appendChild(createEl("h3", "", item.title || ""));
      article.appendChild(createEl("p", "timeline-org", item.organization || ""));
      article.appendChild(createEl("p", "timeline-summary", item.summary || ""));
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
      top.appendChild(createEl("span", "timeline-period", item.period || ""));
      top.appendChild(createEl("span", "timeline-location", item.location || ""));

      article.appendChild(top);
      article.appendChild(createEl("h3", "", item.degree || ""));
      article.appendChild(createEl("p", "timeline-org", item.institution || ""));
      timeline.appendChild(article);
    });
  }

  function renderAll(nextData, options = {}) {
    if (nextData) {
      data = store ? store.normalizeData(nextData) : nextData;
    }
    applyTheme(data, Boolean(options.forceTheme));
    applySettings();
    populateProfile();
    renderSkills();
    renderCertifications();
    initProjectFilters();
    renderExperience();
    renderEducation();
  }

  function initCopyEmail() {
    const copyButtons = [$("copy-email-hero"), $("copy-email-contact")];
    copyButtons.forEach((btn) => {
      if (!btn) return;
      btn.addEventListener("click", async () => {
        const email = data?.contact?.email || "";
        if (!email) return;
        try {
          await navigator.clipboard.writeText(email);
          showToast(`Copied ${email}`);
        } catch {
          showToast(`Email: ${email}`);
        }
      });
    });
  }

  function buildMailtoUrl() {
    const name = $("sender-name")?.value.trim() || "Visitor";
    const phone = $("sender-phone")?.value.trim() || "";
    const email = $("sender-email")?.value.trim() || "";
    const subject = $("sender-subject")?.value.trim() || "Website Inquiry";
    const message = $("sender-message")?.value.trim() || "";
    const phoneLine = phone ? `\nPhone: ${phone}` : "";
    const emailLine = email ? `\nReply-to: ${email}` : "";
    const body = `Hi ${data.shortName || data.name},\n\n${message}\n\nBest regards,\n${name}${phoneLine}${emailLine}`;
    return `mailto:${encodeURIComponent(data?.contact?.email || "")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  function initContactForm() {
    const form = $("contact-form");
    const mailtoBtn = $("compose-mailto-btn");

    if (mailtoBtn) {
      mailtoBtn.addEventListener("click", () => {
        if (form && !form.reportValidity()) return;
        window.location.href = buildMailtoUrl();
        showToast("Opening your email client...");
      });
    }

    if (!form) return;
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (data?.settings?.acceptMessages === false) {
        showToast(
          data.settings.rejectMessageText || "Incoming message requests are currently closed and rejected."
        );
        return;
      }

      const name = $("sender-name").value.trim();
      const phone = $("sender-phone")?.value.trim() || "";
      const email = $("sender-email")?.value.trim() || "";
      const subject = $("sender-subject").value.trim();
      const message = $("sender-message").value.trim();

      if (!name || !phone || !subject || !message) {
        showToast("Please fill in Name, Phone Number, Subject, and Message.");
        return;
      }

      if (store) {
        const res = await store.addMessage({ name, phone, email, subject, message });
        if (res && res.rejected) {
          showToast(res.reason || "Incoming message requests are rejected.");
          return;
        }
        form.reset();
        showToast("Message sent to Admin Inbox!");
      } else {
        window.location.href = buildMailtoUrl();
        showToast("Opening your email client...");
      }
    });
  }

  async function bootstrap() {
    initTheme();
    initMenu();
    initCopyEmail();
    initContactForm();

    if (store) {
      const loaded = await store.loadData();
      renderAll(loaded.data);

      store.subscribe((updatedData) => {
        const prevTheme = data?.settings?.defaultTheme;
        const nextTheme = updatedData?.settings?.defaultTheme;
        renderAll(updatedData, { forceTheme: prevTheme !== nextTheme && !localStorage.getItem("site-theme") });
        showToast("Updated from Admin Panel");
      });

      window.addEventListener("focus", async () => {
        const fresh = await store.loadData();
        if (JSON.stringify(fresh.data) !== JSON.stringify(data)) {
          renderAll(fresh.data);
        }
      });
    } else {
      renderAll(data);
    }
  }

  bootstrap();
})();

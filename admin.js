(() => {
  const store = window.SITE_STORE;
  if (!store) return;

  let draft = store.normalizeData(window.SITE_DATA);
  let messages = [];
  let isDirty = false;
  let storageMode = "localStorage";

  const $ = (id) => document.getElementById(id);

  function showToast(message) {
    const toast = $("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(showToast._timer);
    showToast._timer = window.setTimeout(() => {
      toast.classList.remove("show");
    }, 2800);
  }

  function setDirty(dirty) {
    isDirty = dirty;
    const pill = $("save-state-pill");
    if (!pill) return;
    pill.textContent = dirty ? "Unsaved changes" : "All changes saved";
    pill.classList.toggle("is-dirty", dirty);
  }

  function updateStorageBadge(mode) {
    storageMode = mode;
    const badge = $("storage-mode-badge");
    if (!badge) return;
    if (mode === "server") {
      badge.textContent = "Server Auto-Save (data.js)";
    } else {
      badge.textContent = "Browser Live Sync (localStorage)";
    }
  }

  function initTheme() {
    const root = document.documentElement;
    const saved = localStorage.getItem("site-theme");
    root.setAttribute("data-theme", saved || draft.settings?.defaultTheme || "light");
    store.applyAccentStyles(draft);

    const toggle = $("admin-theme-toggle");
    if (toggle) {
      toggle.addEventListener("click", () => {
        const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        root.setAttribute("data-theme", next);
        localStorage.setItem("site-theme", next);
      });
    }
  }

  function initNavigation() {
    const sidebar = $("admin-sidebar");
    const mobileBtn = $("admin-mobile-nav-btn");
    const navItems = document.querySelectorAll(".admin-nav-item");
    const tabs = document.querySelectorAll(".admin-tab");

    if (mobileBtn && sidebar) {
      mobileBtn.addEventListener("click", () => {
        sidebar.classList.toggle("is-open");
      });
    }

    navItems.forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-tab");
        navItems.forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        tabs.forEach((tab) => {
          tab.classList.toggle("is-active", tab.id === `tab-${target}`);
        });
        if (sidebar) sidebar.classList.remove("is-open");
      });
    });
  }

  function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (typeof text === "string") el.textContent = text;
    return el;
  }

  function makeField(labelText, inputEl) {
    const wrap = createEl("div", "field");
    const label = createEl("label", "", labelText);
    wrap.appendChild(label);
    wrap.appendChild(inputEl);
    return wrap;
  }

  function makeInput(type, value, placeholder, onInput) {
    const input = document.createElement("input");
    input.type = type;
    input.value = value || "";
    if (placeholder) input.placeholder = placeholder;
    input.addEventListener("input", () => {
      onInput(input.value);
      setDirty(true);
    });
    return input;
  }

  function makeTextarea(value, rows, placeholder, onInput) {
    const ta = document.createElement("textarea");
    ta.rows = rows || 3;
    ta.value = value || "";
    if (placeholder) ta.placeholder = placeholder;
    ta.addEventListener("input", () => {
      onInput(ta.value);
      setDirty(true);
    });
    return ta;
  }

  function moveItem(arr, index, delta) {
    const next = index + delta;
    if (next < 0 || next >= arr.length) return false;
    const [item] = arr.splice(index, 1);
    arr.splice(next, 0, item);
    setDirty(true);
    return true;
  }

  function buildItemHeader(title, index, list, onReRender) {
    const head = createEl("div", "repeater-item-head");
    head.appendChild(createEl("span", "repeater-item-title", title));

    const actions = createEl("div", "repeater-item-actions");
    if (Array.isArray(list)) {
      if (index > 0) {
        const up = createEl("button", "mini-btn", "Up");
        up.type = "button";
        up.addEventListener("click", () => {
          if (moveItem(list, index, -1)) onReRender();
        });
        actions.appendChild(up);
      }
      if (index < list.length - 1) {
        const down = createEl("button", "mini-btn", "Down");
        down.type = "button";
        down.addEventListener("click", () => {
          if (moveItem(list, index, 1)) onReRender();
        });
        actions.appendChild(down);
      }
      const del = createEl("button", "mini-btn danger-mini", "Delete");
      del.type = "button";
      del.addEventListener("click", () => {
        list.splice(index, 1);
        setDirty(true);
        onReRender();
      });
      actions.appendChild(del);
    }

    head.appendChild(actions);
    return head;
  }

  function renderOverview() {
    const container = $("overview-stats");
    if (!container) return;
    container.textContent = "";

    const unreadCount = messages.filter((m) => !m.read).length;
    const stats = [
      { label: "Skill Groups", value: (draft.skills || []).length },
      { label: "Certifications", value: (draft.certifications || []).length },
      { label: "Projects", value: (draft.projects || []).length },
      { label: "Experience Roles", value: (draft.experience || []).length },
      { label: "Unread Messages", value: unreadCount }
    ];

    stats.forEach((s) => {
      const card = createEl("div", "stat-card");
      card.appendChild(createEl("span", "stat-label", s.label));
      card.appendChild(createEl("span", "stat-value", String(s.value)));
      container.appendChild(card);
    });
  }

  function refreshPreview() {
    const iframe = $("user-panel-preview");
    if (!iframe) return;
    iframe.src = `index.html?preview=${Date.now()}`;
  }

  function updatePhotoPreview() {
    const img = $("admin-photo-preview");
    const box = img?.parentElement;
    const fallback = $("admin-photo-fallback");
    if (fallback) fallback.textContent = draft.initials || "ME";
    if (!img || !box) return;

    img.onerror = () => box.classList.add("no-photo");
    if (draft.photoUrl) {
      box.classList.remove("no-photo");
      img.src = draft.photoUrl;
    } else {
      box.classList.add("no-photo");
      img.removeAttribute("src");
    }
  }

  function bindProfileTab() {
    const map = [
      ["prof-name", "name"],
      ["prof-short-name", "shortName"],
      ["prof-initials", "initials"],
      ["prof-role", "role"],
      ["prof-affiliation", "affiliation"],
      ["prof-location", "location"],
      ["prof-availability", "availability"],
      ["prof-headline", "headline"],
      ["prof-photo-url", "photoUrl"]
    ];

    map.forEach(([id, key]) => {
      const el = $(id);
      if (!el) return;
      el.value = draft[key] || "";
      el.oninput = () => {
        draft[key] = el.value;
        setDirty(true);
        if (key === "photoUrl" || key === "initials") updatePhotoPreview();
      };
    });

    updatePhotoPreview();

    const fileInput = $("prof-photo-file");
    if (fileInput) {
      fileInput.onchange = () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const image = new Image();
          image.onload = () => {
            const maxDim = 480;
            const scale = Math.min(1, maxDim / Math.max(image.width, image.height));
            const canvas = document.createElement("canvas");
            canvas.width = Math.round(image.width * scale);
            canvas.height = Math.round(image.height * scale);
            const ctx = canvas.getContext("2d");
            ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
            const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
            draft.photoUrl = dataUrl;
            $("prof-photo-url").value = dataUrl;
            updatePhotoPreview();
            setDirty(true);
            showToast("Photo loaded! Click 'Save & Update User Panel' to publish.");
          };
          image.src = String(reader.result);
        };
        reader.readAsDataURL(file);
        fileInput.value = "";
      };
    }

    const clearBtn = $("prof-photo-clear");
    if (clearBtn) {
      clearBtn.onclick = () => {
        draft.photoUrl = "";
        $("prof-photo-url").value = "";
        updatePhotoPreview();
        setDirty(true);
      };
    }

    renderAboutEditor();
    const addAbout = $("add-about-btn");
    if (addAbout) {
      addAbout.onclick = () => {
        draft.about.push("Write a new paragraph about your work or background.");
        setDirty(true);
        renderAboutEditor();
      };
    }
  }

  function renderAboutEditor() {
    const list = $("about-editor-list");
    if (!list) return;
    list.textContent = "";

    draft.about.forEach((paragraph, idx) => {
      const card = createEl("div", "repeater-item");
      card.appendChild(buildItemHeader(`Paragraph ${idx + 1}`, idx, draft.about, renderAboutEditor));
      card.appendChild(
        makeTextarea(paragraph, 3, "Paragraph text...", (val) => {
          draft.about[idx] = val;
        })
      );
      list.appendChild(card);
    });
  }

  function bindContactTab() {
    const contact = (draft.contact = draft.contact || {});
    const settings = (draft.settings = draft.settings || {});

    const bindings = [
      ["contact-email", contact, "email"],
      ["contact-phone", contact, "phone"],
      ["contact-github-url", contact, "github"],
      ["contact-linkedin-url", contact, "linkedin"],
      ["contact-resume-url", contact, "resumeUrl"],
      ["contact-lead-input", settings, "contactLead"],
      ["footer-text-input", settings, "footerText"]
    ];

    bindings.forEach(([id, target, key]) => {
      const el = $(id);
      if (!el) return;
      el.value = target[key] || "";
      el.oninput = () => {
        target[key] = el.value;
        setDirty(true);
      };
    });

    renderHighlightsEditor();
    const addBtn = $("add-highlight-btn");
    if (addBtn) {
      addBtn.onclick = () => {
        draft.highlights.push({ label: "Focus", value: "Cybersecurity & Cloud" });
        setDirty(true);
        renderHighlightsEditor();
      };
    }
  }

  function renderHighlightsEditor() {
    const list = $("highlights-editor-list");
    if (!list) return;
    list.textContent = "";

    draft.highlights.forEach((item, idx) => {
      const card = createEl("div", "repeater-item");
      card.appendChild(buildItemHeader(`Highlight ${idx + 1}`, idx, draft.highlights, renderHighlightsEditor));
      const row = createEl("div", "field-row");
      row.appendChild(
        makeField(
          "Label",
          makeInput("text", item.label, "e.g. Degree", (v) => {
            item.label = v;
          })
        )
      );
      row.appendChild(
        makeField(
          "Value",
          makeInput("text", item.value, "e.g. BE, Information Science", (v) => {
            item.value = v;
          })
        )
      );
      card.appendChild(row);
      list.appendChild(card);
    });
  }

  function renderSkillsEditor() {
    const list = $("skills-editor-list");
    if (!list) return;
    list.textContent = "";

    draft.skills.forEach((group, idx) => {
      const card = createEl("div", "repeater-item");
      card.appendChild(buildItemHeader(`Category ${idx + 1}`, idx, draft.skills, renderSkillsEditor));
      card.appendChild(
        makeField(
          "Category Name",
          makeInput("text", group.category, "e.g. Cybersecurity", (v) => {
            group.category = v;
          })
        )
      );
      card.appendChild(
        makeField(
          "Skills (comma-separated)",
          makeTextarea((group.items || []).join(", "), 3, "Python, Java, C", (v) => {
            group.items = v
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean);
          })
        )
      );
      list.appendChild(card);
    });

    const addBtn = $("add-skill-group-btn");
    if (addBtn) {
      addBtn.onclick = () => {
        draft.skills.push({ category: "New Category", items: ["Skill 1", "Skill 2"] });
        setDirty(true);
        renderSkillsEditor();
      };
    }
  }

  function renderCertsEditor() {
    const list = $("certs-editor-list");
    if (!list) return;
    list.textContent = "";

    draft.certifications.forEach((cert, idx) => {
      const card = createEl("div", "repeater-item");
      card.appendChild(buildItemHeader(`Certification ${idx + 1}`, idx, draft.certifications, renderCertsEditor));
      card.appendChild(
        makeField(
          "Badge Label",
          makeInput("text", cert.badge || "Certified", "Certified", (v) => {
            cert.badge = v;
          })
        )
      );
      card.appendChild(
        makeField(
          "Title",
          makeInput("text", cert.title, "Certification title", (v) => {
            cert.title = v;
          })
        )
      );
      card.appendChild(
        makeField(
          "Focus / Issuer",
          makeInput("text", cert.focus, "Focus area or issuer", (v) => {
            cert.focus = v;
          })
        )
      );
      list.appendChild(card);
    });

    const addBtn = $("add-cert-btn");
    if (addBtn) {
      addBtn.onclick = () => {
        draft.certifications.push({
          badge: "Certified",
          title: "New Certification",
          focus: "Domain or Issuing Body"
        });
        setDirty(true);
        renderCertsEditor();
      };
    }
  }

  function renderTimelineEditors() {
    const expList = $("exp-editor-list");
    if (expList) {
      expList.textContent = "";
      draft.experience.forEach((item, idx) => {
        const card = createEl("div", "repeater-item");
        card.appendChild(buildItemHeader(`Role ${idx + 1}`, idx, draft.experience, renderTimelineEditors));

        const row1 = createEl("div", "field-row");
        row1.appendChild(
          makeField(
            "Role / Title",
            makeInput("text", item.title, "e.g. Project Intern", (v) => {
              item.title = v;
            })
          )
        );
        row1.appendChild(
          makeField(
            "Organization",
            makeInput("text", item.organization, "Company / Organization", (v) => {
              item.organization = v;
            })
          )
        );

        const row2 = createEl("div", "field-row");
        row2.appendChild(
          makeField(
            "Period",
            makeInput("text", item.period, "e.g. January 2025 – Present", (v) => {
              item.period = v;
            })
          )
        );
        row2.appendChild(
          makeField(
            "Location",
            makeInput("text", item.location, "City, Country", (v) => {
              item.location = v;
            })
          )
        );

        card.appendChild(row1);
        card.appendChild(row2);
        card.appendChild(
          makeField(
            "Summary",
            makeTextarea(item.summary, 3, "Describe responsibilities and impact...", (v) => {
              item.summary = v;
            })
          )
        );
        expList.appendChild(card);
      });
    }

    const eduList = $("edu-editor-list");
    if (eduList) {
      eduList.textContent = "";
      draft.education.forEach((item, idx) => {
        const card = createEl("div", "repeater-item");
        card.appendChild(buildItemHeader(`Education ${idx + 1}`, idx, draft.education, renderTimelineEditors));

        const row1 = createEl("div", "field-row");
        row1.appendChild(
          makeField(
            "Degree / Program",
            makeInput("text", item.degree, "e.g. BE, Information Science", (v) => {
              item.degree = v;
            })
          )
        );
        row1.appendChild(
          makeField(
            "Institution",
            makeInput("text", item.institution, "College / University", (v) => {
              item.institution = v;
            })
          )
        );

        const row2 = createEl("div", "field-row");
        row2.appendChild(
          makeField(
            "Period",
            makeInput("text", item.period, "e.g. 2025 – 2027", (v) => {
              item.period = v;
            })
          )
        );
        row2.appendChild(
          makeField(
            "Location",
            makeInput("text", item.location, "City, Country", (v) => {
              item.location = v;
            })
          )
        );

        card.appendChild(row1);
        card.appendChild(row2);
        eduList.appendChild(card);
      });
    }

    const addExp = $("add-exp-btn");
    if (addExp) {
      addExp.onclick = () => {
        draft.experience.unshift({
          period: "2026 – Present",
          title: "New Role",
          organization: "Organization Name",
          location: "India",
          summary: "Describe your work here."
        });
        setDirty(true);
        renderTimelineEditors();
      };
    }

    const addEdu = $("add-edu-btn");
    if (addEdu) {
      addEdu.onclick = () => {
        draft.education.unshift({
          period: "2026 – 2028",
          degree: "New Degree or Course",
          institution: "Institution Name",
          location: "India"
        });
        setDirty(true);
        renderTimelineEditors();
      };
    }
  }

  function renderProjectsEditor() {
    const list = $("projects-editor-list");
    if (!list) return;
    list.textContent = "";

    draft.projects.forEach((project, idx) => {
      const card = createEl("div", "repeater-item");
      card.appendChild(buildItemHeader(`Project ${idx + 1}`, idx, draft.projects, renderProjectsEditor));

      const row1 = createEl("div", "field-row");
      row1.appendChild(
        makeField(
          "Title",
          makeInput("text", project.title, "Project name", (v) => {
            project.title = v;
          })
        )
      );
      row1.appendChild(
        makeField(
          "Category",
          makeInput("text", project.category, "e.g. Cybersecurity, Frontend, AI", (v) => {
            project.category = v;
          })
        )
      );

      const row2 = createEl("div", "field-row");
      row2.appendChild(
        makeField(
          "Year",
          makeInput("text", project.year, "2026", (v) => {
            project.year = v;
          })
        )
      );
      row2.appendChild(
        makeField(
          "Tags (comma-separated)",
          makeInput("text", (project.tags || []).join(", "), "Python, Security, React", (v) => {
            project.tags = v
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean);
          })
        )
      );

      const row3 = createEl("div", "field-row");
      row3.appendChild(
        makeField(
          "Live Preview URL (optional)",
          makeInput("text", project.liveUrl, "https://... or #top", (v) => {
            project.liveUrl = v;
          })
        )
      );
      row3.appendChild(
        makeField(
          "Source Code URL (optional)",
          makeInput("text", project.repoUrl, "https://github.com/...", (v) => {
            project.repoUrl = v;
          })
        )
      );

      card.appendChild(row1);
      card.appendChild(row2);
      card.appendChild(
        makeField(
          "Description",
          makeTextarea(project.description, 3, "Describe what this project does...", (v) => {
            project.description = v;
          })
        )
      );
      card.appendChild(row3);
      list.appendChild(card);
    });

    const addBtn = $("add-project-btn");
    if (addBtn) {
      addBtn.onclick = () => {
        draft.projects.unshift({
          title: "New Project",
          category: "Cybersecurity",
          year: String(new Date().getFullYear()),
          description: "Brief summary of the project and technologies used.",
          tags: ["Python"],
          liveUrl: "",
          repoUrl: draft.contact?.github || ""
        });
        setDirty(true);
        renderProjectsEditor();
      };
    }
  }

  function bindAppearanceTab() {
    const settings = (draft.settings = draft.settings || {});

    const themeSelect = $("setting-default-theme");
    if (themeSelect) {
      themeSelect.value = settings.defaultTheme || "light";
      themeSelect.onchange = () => {
        settings.defaultTheme = themeSelect.value;
        setDirty(true);
      };
    }

    const colorPicker = $("setting-accent-color");
    const colorHex = $("setting-accent-hex");
    const applyAccentPreview = (hex) => {
      if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return;
      settings.accentColor = hex;
      settings.accentHover = store.darkenHex(hex, 0.16);
      if (colorPicker) colorPicker.value = hex;
      if (colorHex) colorHex.value = hex;
      store.applyAccentStyles(draft);
      setDirty(true);
    };

    if (colorPicker && colorHex) {
      const initial = settings.accentColor || "#0284c7";
      colorPicker.value = initial;
      colorHex.value = initial;

      colorPicker.oninput = () => applyAccentPreview(colorPicker.value);
      colorHex.oninput = () => applyAccentPreview(colorHex.value.trim());
    }

    document.querySelectorAll("#accent-presets .color-swatch").forEach((btn) => {
      btn.onclick = () => applyAccentPreview(btn.getAttribute("data-color"));
    });

    const checkMap = [
      ["setting-show-availability", "showAvailability", true],
      ["setting-show-profile-card", "showProfileCard", true],
      ["setting-show-announcement", "showAnnouncement", false]
    ];
    checkMap.forEach(([id, key, defVal]) => {
      const cb = $(id);
      if (!cb) return;
      cb.checked = settings[key] !== undefined ? Boolean(settings[key]) : defVal;
      cb.onchange = () => {
        settings[key] = cb.checked;
        setDirty(true);
      };
    });

    const textMap = [
      ["setting-announcement-text", "announcementText"],
      ["setting-announcement-link-text", "announcementLinkText"],
      ["setting-announcement-link-url", "announcementLinkUrl"]
    ];
    textMap.forEach(([id, key]) => {
      const el = $(id);
      if (!el) return;
      el.value = settings[key] || "";
      el.oninput = () => {
        settings[key] = el.value;
        setDirty(true);
      };
    });

    renderSectionSettings();
  }

  function renderSectionSettings() {
    const list = $("sections-settings-list");
    if (!list) return;
    list.textContent = "";

    const sections = (draft.settings.sections = draft.settings.sections || {});
    const defs = [
      { key: "about", label: "About Section" },
      { key: "skills", label: "Skills Section" },
      { key: "certifications", label: "Certifications Section" },
      { key: "experience", label: "Experience & Education Section" },
      { key: "projects", label: "Projects Section" },
      { key: "contact", label: "Contact Section" }
    ];

    defs.forEach(({ key, label }) => {
      const cfg = (sections[key] = sections[key] || { visible: true, kicker: "", title: "" });
      const card = createEl("div", "repeater-item");

      const head = createEl("div", "repeater-item-head");
      head.appendChild(createEl("span", "repeater-item-title", label));
      card.appendChild(head);

      const toggleLabel = createEl("label", "toggle-row");
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = cfg.visible !== false;
      cb.onchange = () => {
        cfg.visible = cb.checked;
        setDirty(true);
      };
      toggleLabel.appendChild(cb);
      toggleLabel.appendChild(createEl("span", "", "Visible on User Panel"));
      card.appendChild(toggleLabel);

      card.appendChild(
        makeField(
          "Section Kicker",
          makeInput("text", cfg.kicker, "01 / Section", (v) => {
            cfg.kicker = v;
          })
        )
      );
      card.appendChild(
        makeField(
          "Section Title",
          makeInput("text", cfg.title, "Section heading", (v) => {
            cfg.title = v;
          })
        )
      );

      list.appendChild(card);
    });
  }

  function bindMessageControls() {
    const settings = (draft.settings = draft.settings || {});
    const rejectCb = $("setting-reject-messages");
    const rejectText = $("setting-reject-message-text");
    const rejectAllBtn = $("reject-all-messages-btn");

    if (rejectCb) {
      rejectCb.checked = settings.acceptMessages === false;
      rejectCb.onchange = () => {
        settings.acceptMessages = !rejectCb.checked;
        setDirty(true);
      };
    }

    if (rejectText) {
      rejectText.value =
        settings.rejectMessageText || "Incoming message requests are currently closed and rejected.";
      rejectText.oninput = () => {
        settings.rejectMessageText = rejectText.value;
        setDirty(true);
      };
    }

    if (rejectAllBtn) {
      rejectAllBtn.onclick = async () => {
        settings.acceptMessages = false;
        if (rejectCb) rejectCb.checked = true;
        messages = await store.clearAllMessages();
        renderMessages();
        await handleSaveAll("All requests cleared and incoming requests rejected!");
      };
    }
  }

  function renderMessages() {
    bindMessageControls();
    const list = $("messages-list");
    const badge = $("unread-badge");
    const unread = messages.filter((m) => !m.read).length;

    if (badge) {
      badge.hidden = unread === 0;
      badge.textContent = String(unread);
    }

    if (!list) return;
    list.textContent = "";

    if (messages.length === 0) {
      const empty = createEl("div", "admin-card");
      const isRejected = draft.settings?.acceptMessages === false;
      empty.appendChild(
        createEl("h2", "", isRejected ? "All incoming requests are rejected" : "No messages yet")
      );
      empty.appendChild(
        createEl(
          "p",
          "field-help",
          isRejected
            ? "Visitors cannot submit requests through the User Panel Contact Form while rejection mode is enabled."
            : "When someone fills out the Quick Message form in the User Panel, it will show up right here."
        )
      );
      list.appendChild(empty);
      return;
    }

    messages.forEach((msg) => {
      const card = createEl("article", msg.read ? "message-card is-read" : "message-card");
      const head = createEl("div", "message-head");

      const left = createEl("div");
      left.appendChild(createEl("strong", "", msg.subject || "(No subject)"));
      const metaParts = [`From: ${msg.name}`];
      if (msg.phone) metaParts.push(`Phone: ${msg.phone}`);
      if (msg.email) metaParts.push(`Email: ${msg.email}`);
      left.appendChild(createEl("div", "message-meta", metaParts.join(" · ")));

      const dateStr = msg.createdAt ? new Date(msg.createdAt).toLocaleString() : "";
      head.appendChild(left);
      head.appendChild(createEl("span", "message-meta", dateStr));

      card.appendChild(head);
      card.appendChild(createEl("p", "message-body", msg.message || ""));

      const actions = createEl("div", "btn-group-row");
      const toggleBtn = createEl("button", "mini-btn", msg.read ? "Mark Unread" : "Mark Read");
      toggleBtn.type = "button";
      toggleBtn.onclick = async () => {
        messages = await store.toggleMessageRead(msg.id, !msg.read);
        renderMessages();
        renderOverview();
      };
      actions.appendChild(toggleBtn);

      if (msg.phone) {
        const callLink = createEl("a", "mini-btn", "Call");
        callLink.href = `tel:${msg.phone.replace(/\s+/g, "")}`;
        actions.appendChild(callLink);
      }

      if (msg.email) {
        const replyLink = createEl("a", "mini-btn", "Reply via Email");
        replyLink.href = `mailto:${encodeURIComponent(msg.email)}?subject=${encodeURIComponent(`Re: ${msg.subject || ""}`)}`;
        actions.appendChild(replyLink);
      }

      const delBtn = createEl("button", "mini-btn danger-mini", "Delete");
      delBtn.type = "button";
      delBtn.onclick = async () => {
        messages = await store.deleteMessage(msg.id);
        renderMessages();
        renderOverview();
        showToast("Message deleted");
      };
      actions.appendChild(delBtn);

      card.appendChild(actions);
      list.appendChild(card);
    });
  }

  function bindBackupAndSecurityTab() {
    const auth = (draft.settings.adminAuth = draft.settings.adminAuth || {
      username: "syedriyan",
      email: "syedriyan@gmail.com",
      passwordHash: ""
    });

    const userEl = $("cred-username");
    const emailEl = $("cred-email");
    const newPassEl = $("cred-new-password");
    const confirmPassEl = $("cred-confirm-password");
    const statusEl = $("cred-status-text");
    const credForm = $("credentials-form");

    if (userEl) userEl.value = auth.username || "";
    if (emailEl) emailEl.value = auth.email || "";
    if (newPassEl) newPassEl.value = "";
    if (confirmPassEl) confirmPassEl.value = "";
    if (statusEl) {
      statusEl.textContent = `Current login Gmail: ${auth.email} · Username: ${auth.username}`;
    }

    if (credForm) {
      credForm.onsubmit = async (e) => {
        e.preventDefault();
        const nextUsername = userEl ? userEl.value.trim() : "";
        const nextEmail = emailEl ? emailEl.value.trim() : "";
        const nextPass = newPassEl ? newPassEl.value : "";
        const confirmPass = confirmPassEl ? confirmPassEl.value : "";

        if (nextUsername.length < 3) {
          showToast("Username must be at least 3 characters.");
          return;
        }
        if (!nextEmail || !nextEmail.includes("@")) {
          showToast("Please enter a valid Gmail / email address.");
          return;
        }

        if (nextPass || confirmPass) {
          if (nextPass.length < 6) {
            showToast("New password must be at least 6 characters.");
            return;
          }
          if (nextPass !== confirmPass) {
            showToast("Passwords do not match.");
            return;
          }
          auth.passwordHash = store.sha256Hex(nextPass);
        }

        auth.username = nextUsername;
        auth.email = nextEmail;

        if (newPassEl) newPassEl.value = "";
        if (confirmPassEl) confirmPassEl.value = "";
        if (statusEl) {
          statusEl.textContent = `Current login Gmail: ${auth.email} · Username: ${auth.username}`;
        }

        sessionStorage.setItem("admin_auth_session", store.getAdminSessionToken(draft));
        await handleSaveAll("Admin login credentials updated!");
      };
    }

    const exportJsBtn = $("export-data-js-btn");
    if (exportJsBtn) {
      exportJsBtn.onclick = async () => {
        const res = await store.saveDataJsToDisk(draft);
        if (res.ok) {
          showToast(
            res.method === "picker"
              ? "Saved directly to data.js!"
              : "Downloaded data.js — replace data.js in your folder to make it permanent."
          );
        }
      };
    }

    const exportJsonBtn = $("export-json-btn");
    if (exportJsonBtn) {
      exportJsonBtn.onclick = () => {
        const blob = new Blob([JSON.stringify(draft, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "personal-website-backup.json";
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showToast("JSON backup downloaded!");
      };
    }

    const importFile = $("import-json-file");
    if (importFile) {
      importFile.onchange = () => {
        const file = importFile.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async () => {
          try {
            const parsed = JSON.parse(String(reader.result));
            draft = store.normalizeData(parsed);
            renderAllEditors();
            await handleSaveAll("Backup imported and published to User Panel!");
          } catch {
            showToast("Invalid JSON backup file.");
          }
        };
        reader.readAsText(file);
        importFile.value = "";
      };
    }

    const resetBtn = $("reset-defaults-btn");
    if (resetBtn) {
      resetBtn.onclick = async () => {
        if (!window.confirm("Reset all profile details, sections, and settings back to the original defaults?")) {
          return;
        }
        draft = await store.resetData();
        sessionStorage.setItem("admin_auth_session", store.getAdminSessionToken(draft));
        setDirty(false);
        renderAllEditors();
        refreshPreview();
        showToast("Reset to defaults and updated User Panel.");
      };
    }
  }

  function renderAllEditors() {
    store.applyAccentStyles(draft);
    renderOverview();
    bindProfileTab();
    bindContactTab();
    renderSkillsEditor();
    renderCertsEditor();
    renderTimelineEditors();
    renderProjectsEditor();
    bindAppearanceTab();
    renderMessages();
    bindBackupAndSecurityTab();
  }

  async function handleSaveAll(customToast) {
    const result = await store.saveData(draft);
    draft = store.deepClone(result.data);
    setDirty(false);
    renderOverview();
    refreshPreview();
    if (customToast) {
      showToast(customToast);
    } else if (result.persistedToServer) {
      showToast("Saved to data.js and updated User Panel!");
    } else {
      showToast("Saved & updated User Panel live!");
    }
  }

  function updateLoginPhoto() {
    const img = $("login-photo");
    const box = $("login-avatar");
    const fallback = $("login-photo-fallback");
    if (fallback) fallback.textContent = draft.initials || "ME";
    if (!img || !box) return;

    img.onerror = () => box.classList.add("no-photo");
    if (draft.photoUrl) {
      box.classList.remove("no-photo");
      img.src = draft.photoUrl;
      img.alt = draft.name || "Profile Photo";
    } else {
      box.classList.add("no-photo");
      img.removeAttribute("src");
    }
  }

  function setWorkspaceVisible(visible) {
    const overlay = $("login-overlay");
    const topbar = $("admin-topbar");
    const layout = $("admin-layout");
    if (!visible) updateLoginPhoto();
    if (overlay) overlay.hidden = visible;
    if (topbar) topbar.hidden = !visible;
    if (layout) layout.hidden = !visible;
  }

  function initAuthGate(onAuthenticated) {
    const form = $("admin-login-form");
    const identifierInput = $("login-identifier");
    const passwordInput = $("login-password");
    const toggleBtn = $("login-password-toggle");
    const errorEl = $("login-error");
    const logoutBtn = $("admin-logout-btn");

    if (toggleBtn && passwordInput) {
      toggleBtn.onclick = () => {
        const isPass = passwordInput.type === "password";
        passwordInput.type = isPass ? "text" : "password";
        toggleBtn.textContent = isPass ? "Hide" : "Show";
      };
    }

    const expectedToken = store.getAdminSessionToken(draft);
    if (sessionStorage.getItem("admin_auth_session") === expectedToken) {
      setWorkspaceVisible(true);
      onAuthenticated();
    } else {
      setWorkspaceVisible(false);
    }

    if (form && identifierInput && passwordInput) {
      form.onsubmit = (e) => {
        e.preventDefault();
        const identifier = identifierInput.value.trim();
        const password = passwordInput.value;
        if (store.verifyAdminCredentials(draft, identifier, password)) {
          sessionStorage.setItem("admin_auth_session", store.getAdminSessionToken(draft));
          if (errorEl) errorEl.hidden = true;
          passwordInput.value = "";
          passwordInput.type = "password";
          if (toggleBtn) toggleBtn.textContent = "Show";
          setWorkspaceVisible(true);
          onAuthenticated();
        } else {
          if (errorEl) errorEl.hidden = false;
          passwordInput.select();
        }
      };
    }

    if (logoutBtn) {
      logoutBtn.onclick = () => {
        if (isDirty && !window.confirm("You have unsaved changes. Log out anyway?")) {
          return;
        }
        sessionStorage.removeItem("admin_auth_session");
        setWorkspaceVisible(false);
        if (identifierInput) identifierInput.focus();
        showToast("Signed out of Admin Panel");
      };
    }
  }

  async function bootstrap() {
    initNavigation();

    const loaded = await store.loadData();
    draft = store.normalizeData(loaded.data);
    updateStorageBadge(loaded.source === "server" ? "server" : "localStorage");

    initTheme();

    let initialized = false;
    initAuthGate(async () => {
      if (!initialized) {
        initialized = true;
        messages = await store.loadMessages();
        renderAllEditors();
        setDirty(false);
      } else {
        messages = await store.loadMessages();
        renderAllEditors();
      }
    });

    const saveBtn = $("save-all-btn");
    if (saveBtn) {
      saveBtn.onclick = () => handleSaveAll();
    }

    const refreshPreviewBtn = $("refresh-preview-btn");
    if (refreshPreviewBtn) {
      refreshPreviewBtn.onclick = refreshPreview;
    }

    const refreshMsgBtn = $("refresh-messages-btn");
    if (refreshMsgBtn) {
      refreshMsgBtn.onclick = async () => {
        messages = await store.loadMessages();
        renderMessages();
        renderOverview();
        showToast("Inbox refreshed");
      };
    }

    // Ctrl+S shortcut to save
    window.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleSaveAll();
      }
    });

    // Warn before leaving with unsaved changes
    window.addEventListener("beforeunload", (e) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    });

    // Listen for messages sent from User Panel in another tab
    store.subscribe(null, (nextMessages) => {
      messages = Array.isArray(nextMessages) ? nextMessages : [];
      renderMessages();
      renderOverview();
      showToast("New message received from User Panel!");
    });
  }

  bootstrap();
})();

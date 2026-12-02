(() => {
  const STORAGE_KEY = "personal_website_data_v1";
  const MESSAGES_KEY = "personal_website_messages_v1";
  const THEME_KEY = "site-theme";
  const CHANNEL_NAME = "personal_website_sync_v1";

  const BASELINE_DATA = deepClone(window.SITE_DATA || {});

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function isPlainObject(val) {
    return Boolean(val) && typeof val === "object" && !Array.isArray(val);
  }

  function deepMerge(base, override) {
    if (!isPlainObject(base)) return override !== undefined ? deepClone(override) : base;
    const out = deepClone(base);
    if (!isPlainObject(override)) return out;
    Object.keys(override).forEach((key) => {
      const val = override[key];
      if (val === undefined) return;
      if (Array.isArray(val)) {
        out[key] = deepClone(val);
      } else if (isPlainObject(val) && isPlainObject(out[key])) {
        out[key] = deepMerge(out[key], val);
      } else {
        out[key] = deepClone(val);
      }
    });
    return out;
  }

  function normalizeData(raw) {
    const merged = deepMerge(BASELINE_DATA, raw || {});
    merged.about = Array.isArray(merged.about) ? merged.about : [];
    merged.highlights = Array.isArray(merged.highlights) ? merged.highlights : [];
    merged.skills = Array.isArray(merged.skills) ? merged.skills : [];
    merged.certifications = Array.isArray(merged.certifications) ? merged.certifications : [];
    merged.projects = Array.isArray(merged.projects) ? merged.projects : [];
    merged.experience = Array.isArray(merged.experience) ? merged.experience : [];
    merged.education = Array.isArray(merged.education) ? merged.education : [];
    merged.contact = isPlainObject(merged.contact) ? merged.contact : {};
    merged.settings = isPlainObject(merged.settings) ? merged.settings : {};
    merged.settings.sections = isPlainObject(merged.settings.sections) ? merged.settings.sections : {};
    const baseRevision = Number(BASELINE_DATA?.settings?.revision || 0);
    const savedRevision = Number(raw?.settings?.revision || 0);
    if (baseRevision > savedRevision && BASELINE_DATA?.settings?.acceptMessages !== undefined) {
      merged.settings.acceptMessages = Boolean(BASELINE_DATA.settings.acceptMessages);
      merged.settings.revision = baseRevision;
    } else {
      merged.settings.acceptMessages =
        merged.settings.acceptMessages !== undefined ? Boolean(merged.settings.acceptMessages) : true;
    }
    merged.settings.rejectMessageText =
      String(merged.settings.rejectMessageText || "").trim() ||
      "Incoming message requests are currently closed and rejected.";
    const rawAuth = isPlainObject(merged.settings.adminAuth) ? merged.settings.adminAuth : {};
    merged.settings.adminAuth = {
      username: String(rawAuth.username || "syedriyan").trim() || "syedriyan",
      email: String(rawAuth.email || "syedriyan@gmail.com").trim() || "syedriyan@gmail.com",
      passwordHash:
        String(rawAuth.passwordHash || "").trim() ||
        "f1d11bd396d75cfe675cbcb5fe38486d4efdfcd87746c5af8bde2543cfede55c"
    };
    delete merged.settings.adminPinHash;
    return merged;
  }

  // Compact pure-JS SHA-256 so PIN hashing works identically on file:// and http://
  function sha256Hex(ascii) {
    const rightRotate = (value, amount) => (value >>> amount) | (value << (32 - amount));
    const mathPow = Math.pow;
    const maxWord = mathPow(2, 32);
    let result = "";
    const words = [];
    const asciiBitLength = ascii.length * 8;

    let hash = (sha256Hex.h = sha256Hex.h || []);
    let k = (sha256Hex.k = sha256Hex.k || []);
    let primeCounter = k.length;

    const isComposite = {};
    for (let candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      }
    }

    ascii += "\x80";
    while ((ascii.length % 64) - 56) ascii += "\x00";
    for (let i = 0; i < ascii.length; i++) {
      const j = ascii.charCodeAt(i);
      if (j >> 8) return "";
      words[i >> 2] |= j << (((3 - i) % 4) * 8);
    }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;

    for (let j = 0; j < words.length; ) {
      const w = words.slice(j, (j += 16));
      const oldHash = hash.slice(0);
      hash = hash.slice(0, 8);

      for (let i = 0; i < 64; i++) {
        const w15 = w[i - 15];
        const w2 = w[i - 2];
        const a = hash[0];
        const e = hash[4];
        const temp1 =
          hash[7] +
          (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
          ((e & hash[5]) ^ (~e & hash[6])) +
          k[i] +
          (w[i] =
            i < 16
              ? w[i]
              : (w[i - 16] +
                  (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                  w[i - 7] +
                  (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
                0);
        const temp2 =
          (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
          ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));

        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
      }

      for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }

    for (let i = 0; i < 8; i++) {
      for (let j = 3; j + 1; j--) {
        const b = (hash[i] >> (j * 8)) & 255;
        result += (b < 16 ? 0 : "") + b.toString(16);
      }
    }
    // Reset cached initial constants on function to avoid mutation across calls
    sha256Hex.h = null;
    sha256Hex.k = null;
    return result;
  }

  function hexToRgb(hex) {
    if (typeof hex !== "string") return null;
    const cleaned = hex.trim().replace(/^#/, "");
    if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return null;
    return {
      r: parseInt(cleaned.slice(0, 2), 16),
      g: parseInt(cleaned.slice(2, 4), 16),
      b: parseInt(cleaned.slice(4, 6), 16)
    };
  }

  function darkenHex(hex, factor = 0.16) {
    const rgb = hexToRgb(hex);
    if (!rgb) return hex;
    const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
    const r = clamp(rgb.r * (1 - factor));
    const g = clamp(rgb.g * (1 - factor));
    const b = clamp(rgb.b * (1 - factor));
    return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  }

  function applyAccentStyles(data) {
    const root = document.documentElement;
    const accent = data?.settings?.accentColor;
    const rgb = hexToRgb(accent);
    if (!rgb) return;
    const hover = data?.settings?.accentHover || darkenHex(accent, 0.16);
    root.style.setProperty("--accent", accent);
    root.style.setProperty("--accent-hover", hover);
    root.style.setProperty("--accent-soft", `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.12)`);
  }

  let serverAvailableCache = null;

  async function isServerAvailable(force = false) {
    if (location.protocol !== "http:" && location.protocol !== "https:") {
      return false;
    }
    if (serverAvailableCache !== null && !force) return serverAvailableCache;
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      if (!res.ok) {
        serverAvailableCache = false;
        return false;
      }
      const json = await res.json();
      serverAvailableCache = Boolean(json && json.ok);
      return serverAvailableCache;
    } catch {
      serverAvailableCache = false;
      return false;
    }
  }

  function readLocalData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return normalizeData(BASELINE_DATA);
      return normalizeData(JSON.parse(raw));
    } catch {
      return normalizeData(BASELINE_DATA);
    }
  }

  function writeLocalData(data) {
    const normalized = normalizeData(data);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore quota errors if very large images are pasted
    }
    return normalized;
  }

  function clearLocalData() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }

  let channel = null;
  try {
    if ("BroadcastChannel" in window) {
      channel = new BroadcastChannel(CHANNEL_NAME);
    }
  } catch {
    channel = null;
  }

  function broadcastUpdate(type, payload) {
    if (channel) {
      try {
        channel.postMessage({ type, payload, timestamp: Date.now() });
      } catch {
        // Ignore
      }
    }
  }

  async function loadData() {
    const hasServer = await isServerAvailable();
    if (hasServer) {
      try {
        const res = await fetch("/api/data", { cache: "no-store" });
        if (res.ok) {
          const json = await res.json();
          if (json && json.data) {
            const normalized = normalizeData(json.data);
            writeLocalData(normalized);
            return { data: normalized, source: "server" };
          }
        }
      } catch {
        // Fall back to localStorage
      }
    }
    const hasLocal = Boolean(localStorage.getItem(STORAGE_KEY));
    return {
      data: readLocalData(),
      source: hasLocal ? "localStorage" : "default"
    };
  }

  async function saveData(nextData) {
    const normalized = writeLocalData(nextData);
    window.SITE_DATA = deepClone(normalized);

    let persistedToServer = false;
    const hasServer = await isServerAvailable();
    if (hasServer) {
      try {
        const res = await fetch("/api/data", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data: normalized })
        });
        persistedToServer = res.ok;
      } catch {
        persistedToServer = false;
      }
    }

    broadcastUpdate("site-data-updated", normalized);
    return { data: normalized, persistedToServer };
  }

  async function resetData() {
    clearLocalData();
    const fresh = normalizeData(BASELINE_DATA);
    const hasServer = await isServerAvailable();
    if (hasServer) {
      try {
        await fetch("/api/data", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data: fresh })
        });
      } catch {
        // Ignore
      }
    }
    broadcastUpdate("site-data-updated", fresh);
    return fresh;
  }

  function exportDataJsContent(data) {
    const normalized = normalizeData(data);
    return `/**\n * Personal Website Configuration\n * Updated via Admin Panel on ${new Date().toISOString()}\n */\nwindow.SITE_DATA = ${JSON.stringify(normalized, null, 2)};\n`;
  }

  async function saveDataJsToDisk(data) {
    const content = exportDataJsContent(data);
    if (typeof window.showSaveFilePicker === "function") {
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: "data.js",
          types: [
            {
              description: "JavaScript Data File",
              accept: { "text/javascript": [".js"] }
            }
          ]
        });
        const writable = await handle.createWritable();
        await writable.write(content);
        await writable.close();
        return { method: "picker", ok: true };
      } catch (err) {
        if (err && err.name === "AbortError") {
          return { method: "picker", ok: false, cancelled: true };
        }
      }
    }

    const blob = new Blob([content], { type: "text/javascript;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "data.js";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    return { method: "download", ok: true };
  }

  function readLocalMessages() {
    try {
      const raw = localStorage.getItem(MESSAGES_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function writeLocalMessages(messages) {
    try {
      localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages));
    } catch {
      // Ignore
    }
  }

  async function loadMessages() {
    const hasServer = await isServerAvailable();
    if (hasServer) {
      try {
        const res = await fetch("/api/messages", { cache: "no-store" });
        if (res.ok) {
          const json = await res.json();
          if (Array.isArray(json.messages)) {
            writeLocalMessages(json.messages);
            return json.messages;
          }
        }
      } catch {
        // Fallback
      }
    }
    return readLocalMessages();
  }

  async function addMessage(entry) {
    const latest = await loadData();
    if (latest?.data?.settings?.acceptMessages === false) {
      return {
        ok: false,
        rejected: true,
        reason:
          latest.data.settings.rejectMessageText ||
          "Incoming message requests are currently closed and rejected."
      };
    }

    const msg = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: String(entry.name || "").trim(),
      phone: String(entry.phone || "").trim(),
      email: String(entry.email || "").trim(),
      subject: String(entry.subject || "").trim(),
      message: String(entry.message || "").trim(),
      createdAt: new Date().toISOString(),
      read: false
    };

    const current = readLocalMessages();
    const updated = [msg, ...current];
    writeLocalMessages(updated);

    const hasServer = await isServerAvailable();
    if (hasServer) {
      try {
        const res = await fetch("/api/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(msg)
        });
        if (res.status === 403) {
          writeLocalMessages(current);
          return {
            ok: false,
            rejected: true,
            reason: "Incoming message requests are currently closed and rejected."
          };
        }
      } catch {
        // Ignore
      }
    }

    broadcastUpdate("messages-updated", updated);
    return { ok: true, rejected: false, message: msg };
  }

  async function clearAllMessages() {
    writeLocalMessages([]);
    const hasServer = await isServerAvailable();
    if (hasServer) {
      try {
        await fetch("/api/messages", { method: "DELETE" });
      } catch {
        // Ignore
      }
    }
    broadcastUpdate("messages-updated", []);
    return [];
  }

  async function toggleMessageRead(id, readState) {
    const updated = readLocalMessages().map((m) => (m.id === id ? { ...m, read: readState } : m));
    writeLocalMessages(updated);

    const hasServer = await isServerAvailable();
    if (hasServer) {
      try {
        await fetch(`/api/messages/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ read: readState })
        });
      } catch {
        // Ignore
      }
    }

    broadcastUpdate("messages-updated", updated);
    return updated;
  }

  async function deleteMessage(id) {
    const updated = readLocalMessages().filter((m) => m.id !== id);
    writeLocalMessages(updated);

    const hasServer = await isServerAvailable();
    if (hasServer) {
      try {
        await fetch(`/api/messages/${encodeURIComponent(id)}`, {
          method: "DELETE"
        });
      } catch {
        // Ignore
      }
    }

    broadcastUpdate("messages-updated", updated);
    return updated;
  }

  function subscribe(onDataChange, onMessagesChange) {
    const handleStorage = (event) => {
      if (event.key === STORAGE_KEY && typeof onDataChange === "function") {
        onDataChange(readLocalData());
      }
      if (event.key === MESSAGES_KEY && typeof onMessagesChange === "function") {
        onMessagesChange(readLocalMessages());
      }
    };
    window.addEventListener("storage", handleStorage);

    const handleChannel = (event) => {
      const msg = event.data;
      if (!msg) return;
      if (msg.type === "site-data-updated" && typeof onDataChange === "function") {
        onDataChange(normalizeData(msg.payload));
      }
      if (msg.type === "messages-updated" && typeof onMessagesChange === "function") {
        onMessagesChange(Array.isArray(msg.payload) ? msg.payload : readLocalMessages());
      }
    };
    if (channel) {
      channel.addEventListener("message", handleChannel);
    }

    return () => {
      window.removeEventListener("storage", handleStorage);
      if (channel) channel.removeEventListener("message", handleChannel);
    };
  }

  function getAdminSessionToken(data) {
    const auth = data?.settings?.adminAuth || {};
    return sha256Hex(`${auth.username || ""}|${(auth.email || "").toLowerCase()}|${auth.passwordHash || ""}`);
  }

  function verifyAdminCredentials(data, identifier, password) {
    const auth = data?.settings?.adminAuth || {};
    const idClean = String(identifier || "").trim().toLowerCase();
    if (!idClean || !password) return false;
    const matchesEmail = idClean === String(auth.email || "").trim().toLowerCase();
    const matchesUser = idClean === String(auth.username || "").trim().toLowerCase();
    if (!matchesEmail && !matchesUser) return false;
    return sha256Hex(String(password)) === auth.passwordHash;
  }

  window.SITE_STORE = {
    STORAGE_KEY,
    MESSAGES_KEY,
    THEME_KEY,
    BASELINE_DATA: deepClone(BASELINE_DATA),
    deepClone,
    normalizeData,
    sha256Hex,
    getAdminSessionToken,
    verifyAdminCredentials,
    darkenHex,
    applyAccentStyles,
    isServerAvailable,
    loadData,
    saveData,
    resetData,
    exportDataJsContent,
    saveDataJsToDisk,
    loadMessages,
    addMessage,
    clearAllMessages,
    toggleMessageRead,
    deleteMessage,
    subscribe
  };
})();

"use strict";

const state = {
  library: [],
  libraryLoaded: false,
};

const tabLinks = document.querySelectorAll(".tab");
const panelCheck = document.getElementById("panel-check");
const panelLibrary = document.getElementById("panel-library");

const checkForm = document.getElementById("check-form");
const checkText = document.getElementById("check-text");
const checkFile = document.getElementById("check-file");
const checkCount = document.getElementById("check-count");
const checkSubmit = document.getElementById("check-submit");
const checkError = document.getElementById("check-error");
const resultEl = document.getElementById("result");

const libraryForm = document.getElementById("library-form");
const libTitle = document.getElementById("lib-title");
const libText = document.getElementById("lib-text");
const libFile = document.getElementById("lib-file");
const libCount = document.getElementById("lib-count");
const libSubmit = document.getElementById("lib-submit");
const libError = document.getElementById("lib-error");
const libStatus = document.getElementById("lib-status");

const libraryMeta = document.getElementById("library-meta");
const libraryError = document.getElementById("library-error");
const libraryList = document.getElementById("library-list");
const libraryEmpty = document.getElementById("library-empty");
const loadSamplesBtn = document.getElementById("load-samples");

const VERDICT_COPY = {
  low: ["Low similarity", "No strong overlap with the reference library."],
  medium: ["Partial similarity", "Some passages are close to the library. Review the matches below."],
  high: ["High similarity", "Text overlaps closely with a reference document. Review the matches below."],
};

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "style") {
      Object.assign(node.style, value);
    } else if (key === "className") {
      node.className = value;
    } else if (value === true) {
      node.setAttribute(key, "");
    } else if (value !== null && value !== undefined && value !== false) {
      node.setAttribute(key, value);
    }
  }
  for (const child of [].concat(children)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return node;
}

function wordCount(text) {
  const matches = text.match(/[\p{L}\p{N}]+/gu);
  return matches ? matches.length : 0;
}

function pct(value) {
  return Math.round(value * 100);
}

function plural(count, word) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

async function api(path, options = {}) {
  let response;
  try {
    response = await fetch(path, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
  } catch (error) {
    throw new Error("Could not reach the server. Make sure it is running and try again.");
  }
  let data = null;
  try {
    data = await response.json();
  } catch (error) {
    data = null;
  }
  if (!response.ok) {
    throw new Error((data && typeof data.detail === "string" && data.detail) || "Something went wrong. Try again.");
  }
  return data;
}

/* Messages */

function showCheckError(message, action) {
  checkError.replaceChildren(document.createTextNode(message));
  if (action) {
    const button = el("button", { className: "inline-link", type: "button" }, action.label);
    button.addEventListener("click", action.onClick);
    checkError.append(" ", button);
  }
  checkError.hidden = false;
}

function clearCheckError() {
  checkError.hidden = true;
  checkError.replaceChildren();
}

function showLibError(message) {
  libError.textContent = message;
  libError.hidden = false;
  libStatus.hidden = true;
}

function showLibStatus(message) {
  libStatus.textContent = message;
  libStatus.hidden = false;
  libError.hidden = true;
}

function clearLibMessages() {
  libError.hidden = true;
  libStatus.hidden = true;
}

function showLibraryError(message, options = {}) {
  libraryError.replaceChildren(document.createTextNode(message));
  if (options.retry) {
    const button = el("button", { className: "inline-link", type: "button" }, "Try again");
    button.addEventListener("click", () => loadLibrary());
    libraryError.append(" ", button);
  }
  libraryError.hidden = false;
}

function clearLibraryError() {
  libraryError.hidden = true;
  libraryError.replaceChildren();
}

/* Controls */

function setBusy(button, busy, busyLabel, idleLabel) {
  button.disabled = busy;
  button.classList.toggle("is-loading", busy);
  button.setAttribute("aria-busy", String(busy));
  button.textContent = busy ? busyLabel : idleLabel;
}

function updateCount(textarea, target) {
  target.textContent = plural(wordCount(textarea.value), "word");
}

function wireFile(input, onLoad) {
  input.addEventListener("change", () => {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      input.value = "";
      onLoad(String(reader.result || ""), file.name, false);
    };
    reader.onerror = () => {
      input.value = "";
      onLoad("", file.name, true);
    };
    reader.readAsText(file);
  });
}

checkText.addEventListener("input", () => updateCount(checkText, checkCount));
libText.addEventListener("input", () => updateCount(libText, libCount));

wireFile(checkFile, (text, name, failed) => {
  if (failed) {
    showCheckError("Could not read that file. Try another .txt file.");
    return;
  }
  checkText.value = text;
  updateCount(checkText, checkCount);
  clearCheckError();
  checkText.focus();
});

wireFile(libFile, (text, name, failed) => {
  if (failed) {
    showLibError("Could not read that file. Try another .txt file.");
    return;
  }
  libText.value = text;
  updateCount(libText, libCount);
  if (!libTitle.value.trim()) {
    libTitle.value = name
      .replace(/\.[^.]+$/, "")
      .replace(/[_]+/g, " ")
      .trim();
  }
  clearLibMessages();
  libText.focus();
});

/* Routing */

function applyRoute() {
  const onLibrary = location.hash === "#library";
  panelCheck.hidden = onLibrary;
  panelLibrary.hidden = !onLibrary;
  tabLinks.forEach((link) => {
    const active = link.getAttribute("href") === (onLibrary ? "#library" : "#check");
    link.classList.toggle("is-active", active);
    if (active) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
  if (onLibrary) clearCheckError();
  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", applyRoute);

/* Library */

async function loadLibrary() {
  clearLibraryError();
  if (!state.libraryLoaded) libraryMeta.textContent = "Loading...";
  try {
    const data = await api("/api/library");
    state.library = data.documents;
    state.libraryLoaded = true;
    renderLibrary();
  } catch (error) {
    libraryMeta.textContent = "Unavailable";
    showLibraryError(error.message, { retry: true });
  }
}

function renderLibrary() {
  const docs = state.library;
  libraryMeta.textContent = docs.length ? plural(docs.length, "document") : "No documents";
  libraryEmpty.hidden = docs.length > 0;
  libraryList.hidden = docs.length === 0;
  libraryList.replaceChildren(...docs.map(renderDocRow));
}

function renderDocRow(doc) {
  const removeBtn = el(
    "button",
    { className: "btn-text btn-text--danger", type: "button", "aria-label": `Remove ${doc.title}` },
    "Remove",
  );
  removeBtn.addEventListener("click", () => removeDocument(doc, removeBtn));
  return el("li", { className: "doc-row" }, [
    el("div", { className: "doc-main" }, [
      el("p", { className: "doc-title" }, doc.title),
      el("p", { className: "doc-meta" }, `${plural(doc.word_count, "word")} · Added ${doc.created_at}`),
    ]),
    removeBtn,
  ]);
}

async function removeDocument(doc, button) {
  clearLibraryError();
  button.disabled = true;
  button.textContent = "Removing...";
  try {
    await api(`/api/library/${doc.id}`, { method: "DELETE" });
    clearResult();
    showLibStatus(`Removed "${doc.title}" from the library.`);
    await loadLibrary();
  } catch (error) {
    showLibraryError(error.message);
    button.disabled = false;
    button.textContent = "Remove";
  }
}

libraryForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearLibMessages();
  const text = libText.value.trim();
  const words = wordCount(text);
  if (words === 0) {
    showLibError("Add the document text first.");
    libText.focus();
    return;
  }
  if (words < 3) {
    showLibError("Add at least three words of document text.");
    libText.focus();
    return;
  }
  setBusy(libSubmit, true, "Adding...", "Add to library");
  try {
    const doc = await api("/api/library", {
      method: "POST",
      body: JSON.stringify({ title: libTitle.value, text }),
    });
    libTitle.value = "";
    libText.value = "";
    updateCount(libText, libCount);
    clearResult();
    showLibStatus(`Added "${doc.title}" to the library.`);
    await loadLibrary();
  } catch (error) {
    showLibError(error.message);
  } finally {
    setBusy(libSubmit, false, "Adding...", "Add to library");
  }
});

loadSamplesBtn.addEventListener("click", async () => {
  clearLibraryError();
  clearLibMessages();
  loadSamplesBtn.disabled = true;
  loadSamplesBtn.classList.add("is-loading");
  loadSamplesBtn.textContent = "Loading samples...";
  try {
    const data = await api("/api/library/samples", { method: "POST" });
    clearResult();
    await loadLibrary();
    showLibStatus(
      data.added
        ? `Added ${plural(data.added, "sample document")}.`
        : "Sample documents are already in the library.",
    );
  } catch (error) {
    showLibraryError(error.message);
  } finally {
    loadSamplesBtn.disabled = false;
    loadSamplesBtn.classList.remove("is-loading");
    loadSamplesBtn.textContent = "Load sample documents";
  }
});

/* Check */

function clearResult() {
  resultEl.hidden = true;
  resultEl.replaceChildren();
}

function fillBar(container, value) {
  const fill = container.firstElementChild;
  fill.style.width = "0%";
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      fill.style.width = `${pct(value)}%`;
    });
  });
}

function renderResult(result) {
  const [label, note] = VERDICT_COPY[result.verdict] || VERDICT_COPY.low;

  const meter = el("div", { className: "meter", "aria-hidden": "true" }, el("span", { className: "meter-fill" }));
  const verdict = el("div", { className: `verdict verdict--${result.verdict}` }, [
    el("div", { className: "verdict-score" }, [String(pct(result.score)), el("span", { className: "pct" }, "%")]),
    el("div", { className: "verdict-text" }, [
      el("p", { className: "verdict-label" }, label),
      el("p", { className: "verdict-note" }, note),
    ]),
    meter,
  ]);
  fillBar(meter, result.score);

  const sourceRows = result.sources.map((source) => {
    const bar = el("div", { className: `bar bar--${source.verdict}`, "aria-hidden": "true" }, el("span"));
    fillBar(bar, source.score);
    return el("li", { className: "source-row" }, [
      el("div", { className: "source-top" }, [
        el("span", { className: "source-title" }, source.title),
        el("span", { className: "source-score" }, `${pct(source.score)}%`),
      ]),
      bar,
      el("p", { className: "source-parts" }, `Lexical ${pct(source.lexical)}% · Sequence ${pct(source.sequence)}%`),
    ]);
  });

  const matchesBody = result.matches.length
    ? el(
        "ol",
        { className: "match-list" },
        result.matches.map((match) =>
          el("li", { className: "match" }, [
            el("div", { className: "match-side" }, [
              el("p", { className: "match-tag" }, "Submitted text"),
              el("blockquote", { className: "match-query" }, match.query),
            ]),
            el("div", { className: "match-side" }, [
              el("p", { className: "match-tag match-tag-row" }, [
                el("span", {}, ["Source: ", el("strong", {}, match.source_title)]),
                el("span", { className: "match-score" }, `${pct(match.score)}% match`),
              ]),
              el("blockquote", { className: "match-source" }, match.source),
            ]),
          ]),
        ),
      )
    : el("p", { className: "note" }, `No passages reached the ${pct(result.passage_threshold)}% match threshold.`);

  resultEl.replaceChildren(
    el(
      "p",
      { className: "meta result-meta" },
      `Checked ${plural(result.word_count, "word")} against ${plural(result.document_count, "reference document")}.`,
    ),
    verdict,
    el("section", { className: "result-section", "aria-label": "Reference sources" }, [
      el("div", { className: "section-head" }, [
        el("h2", {}, "Reference sources"),
        el("span", { className: "meta" }, `${plural(result.document_count, "document")} compared`),
      ]),
      el("ul", { className: "source-list" }, sourceRows),
    ]),
    el("section", { className: "result-section", "aria-label": "Matched passages" }, [
      el("div", { className: "section-head" }, [
        el("h2", {}, "Matched passages"),
        el("span", { className: "meta" }, result.matches.length ? `${result.matches.length} found` : "None found"),
      ]),
      matchesBody,
    ]),
  );
  resultEl.hidden = false;
  resultEl.classList.remove("enter");
  void resultEl.offsetWidth;
  resultEl.classList.add("enter");
  resultEl.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "start" });
}

checkForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearCheckError();
  const text = checkText.value.trim();
  const words = wordCount(text);
  if (words === 0) {
    showCheckError("Add some text to check.");
    checkText.focus();
    return;
  }
  if (words < 3) {
    showCheckError("Add at least three words to compare.");
    checkText.focus();
    return;
  }
  if (state.libraryLoaded && state.library.length === 0) {
    showCheckError("The reference library is empty. Add documents first.", {
      label: "Open reference library",
      onClick: () => {
        location.hash = "#library";
      },
    });
    return;
  }
  setBusy(checkSubmit, true, "Checking...", "Check text");
  try {
    const result = await api("/api/check", {
      method: "POST",
      body: JSON.stringify({ text }),
    });
    renderResult(result);
  } catch (error) {
    showCheckError(error.message);
  } finally {
    setBusy(checkSubmit, false, "Checking...", "Check text");
  }
});

/* Init */

applyRoute();
loadLibrary();

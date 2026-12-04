import {
  validate,
  validateEdits,
  parsePlan,
  retainedCompletions,
  FIELDS,
  LABELS,
} from "./model.mjs?v=8";
import { createLocale } from "./locale.mjs?v=9";
import { switchPlannerLanguage } from "./language.mjs";

switchPlannerLanguage(mountPlanner);

function mountPlanner(draft) {
  const listener = new AbortController();
  const {
    t,
    cards,
    summary,
    remainingSummary,
    progress: progressText,
    notes: notesText,
    importDescription,
  } = createLocale(document.documentElement.lang);
  const $ = (id) => document.getElementById(id);
  // Previously cached pages identify these controls by name.
  const shotChoices = [
    ...$("planner").querySelectorAll('[data-shot-choice], input[name="shot"]'),
  ];
  let plan = null;
  let pending = null;
  let revision = 0;
  let importSequence = 0;
  let feedbackSequence = 0;
  const fieldError = document.createElement("p");
  fieldError.id = "field-error";
  fieldError.className = "hint";
  const invalidControls = new Map();
  let checklistStale = false;
  const checklistMessage = t(
    "Entries changed. Update the plan before marking or clearing shots.",
  );
  // Build the action here so cached versions of either page get it too.
  const checklistNotice = document.createElement("div");
  checklistNotice.id = "checklist-edits";
  checklistNotice.className = "notice no-print";
  checklistNotice.hidden = true;
  const noticeText = document.createElement("p");
  noticeText.id = "checklist-edits-message";
  noticeText.textContent = checklistMessage;
  const rebuildButton = document.createElement("button");
  rebuildButton.type = "submit";
  rebuildButton.setAttribute("form", "planner");
  rebuildButton.setAttribute("aria-describedby", noticeText.id);
  rebuildButton.textContent = t("Build updated plan");
  checklistNotice.append(noticeText, rebuildButton);
  $("shots").before(checklistNotice);

  function planChanged() {
    revision++;
    const manual = $("manual-copy");
    if (manual) {
      manual.remove();
      status("");
    }
  }

  function showManualCopy(text, focusOnOpen) {
    $("manual-copy")?.remove();
    const label = document.createElement("label");
    label.id = "manual-copy";
    label.className = "no-print";
    label.textContent = t("Checklist text for copying");
    const field = document.createElement("textarea");
    field.readOnly = true;
    field.rows = 5;
    field.value = text;
    label.append(field);
    $("copy").closest(".actions").after(label);
    if (focusOnOpen) {
      field.focus();
      field.select();
    }
    status(
      t(
        "Automatic copy is unavailable. Use your device’s Copy command in the checklist text field.",
      ),
    );
  }

  function clearFieldError() {
    for (const [control, description] of invalidControls) {
      control.removeAttribute("aria-invalid");
      if (description === null) control.removeAttribute("aria-describedby");
      else control.setAttribute("aria-describedby", description);
    }
    invalidControls.clear();
    fieldError.remove();
  }
  function focusFieldError(error) {
    clearFieldError();
    const controls = error.field === "shots" ? shotChoices : [$(error.field)];
    const first = controls[0];
    const details = first.closest("details");
    if (details) details.open = true;
    fieldError.textContent = t(error.message);
    const group = first.closest("fieldset");
    if (group) group.append(fieldError);
    else first.after(fieldError);
    for (const control of controls) {
      const description = control.getAttribute("aria-describedby");
      invalidControls.set(control, description);
      control.setAttribute("aria-invalid", "true");
      control.setAttribute(
        "aria-describedby",
        [description, fieldError.id].filter(Boolean).join(" "),
      );
    }
    status("");
    first.focus();
  }

  function hasDraft() {
    return (
      plan !== null ||
      ["title", "products", "notes", ...FIELDS].some(
        (id) => $(id).value !== $(id).defaultValue,
      ) ||
      shotChoices.some((shot) => shot.checked !== shot.defaultChecked)
    );
  }
  function status(message, error = false) {
    feedbackSequence++;
    $("status").textContent = t(message);
    $("status").classList.toggle("error", error);
  }
  function dismissStaleImport() {
    if (!pending) return false;
    pending = null;
    $("import-preview").hidden = true;
    return true;
  }
  function reselectFileMessage() {
    return t(
      "The plan changed while the file was opening. Choose the file again.",
    );
  }
  function readForm() {
    return validateEdits(
      {
        version: 1,
        title: $("title").value,
        products: $("products")
          .value.split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        shots: shotChoices
          .filter((shot) => shot.checked)
          .map((shot) => shot.value),
        setup: Object.fromEntries(FIELDS.map((k) => [k, $(k).value])),
        notes: $("notes").value,
        completed: [],
      },
      plan?.products,
    );
  }
  function fill(p) {
    $("title").value = p.title;
    $("products").value = p.products.join("\n");
    shotChoices.forEach((x) => {
      x.checked = p.shots.includes(x.value);
    });
    FIELDS.forEach((k) => {
      $(k).value = p.setup[k];
    });
    $("notes").value = p.notes;
  }
  const remainingOnly = $("remaining-only");
  function filterShots() {
    if (!remainingOnly) return;
    const checks = $("shots").querySelectorAll("input");
    for (const check of checks) {
      check.closest("li").hidden = remainingOnly.checked && check.checked;
    }
    $("copy").textContent = t(
      remainingOnly.checked ? "Copy remaining shots" : "Copy checklist",
    );
    $("remaining-empty").hidden =
      !remainingOnly.checked ||
      !checks.length ||
      plan.completed.length !== checks.length;
    $("copy").disabled = !$("remaining-empty").hidden;
  }
  if (remainingOnly) {
    $("checklist-filter").hidden = false;
    remainingOnly.addEventListener("change", () => {
      // A pending clipboard response and any manual text belong to the old view.
      status("");
      $("manual-copy")?.remove();
      filterShots();
    });
  }
  function progress() {
    $("new-batch").disabled = plan.completed.length === 0;
    $("progress").textContent = progressText(
      plan.completed.length,
      cards(plan).length,
    );
    filterShots();
  }
  function setChecklistStale(stale) {
    checklistStale = stale;
    checklistNotice.hidden = !stale;
    for (const check of $("shots").querySelectorAll("input")) {
      check.disabled = stale;
    }
    $("new-batch").disabled = stale || plan.completed.length === 0;
    if (stale) showBatchConfirmation(false);
  }
  function checklistMatchesEntries() {
    try {
      return matchesForm(readForm(), plan);
    } catch (error) {
      if (error.field) return false;
      throw error;
    }
  }
  function render() {
    $("empty").hidden = true;
    $("result").hidden = false;
    $("result-title").textContent = plan.title;
    $("setup-list").replaceChildren();
    FIELDS.forEach((k, i) => {
      const dt = document.createElement("dt");
      const dd = document.createElement("dd");
      dt.textContent = t(LABELS[i]);
      dd.textContent = plan.setup[k] || t("Not recorded");
      $("setup-list").append(dt, dd);
    });
    $("result-notes").textContent = plan.notes ? notesText(plan.notes) : "";
    $("shots").replaceChildren();
    cards(plan).forEach((c, index) => {
      const li = document.createElement("li");
      li.value = index + 1;
      const label = document.createElement("label");
      const check = document.createElement("input");
      const span = document.createElement("span");
      const small = document.createElement("small");
      check.type = "checkbox";
      check.checked = plan.completed.includes(c.id);
      check.dataset.shot = c.id;
      span.textContent = `${c.product} — ${c.label}`;
      small.textContent = c.prompt;
      span.append(small);
      label.append(check, span);
      li.append(label);
      $("shots").append(li);
      check.addEventListener("change", () => {
        plan.completed = check.checked
          ? [...plan.completed, c.id]
          : plan.completed.filter((x) => x !== c.id);
        planChanged();
        if (dismissStaleImport()) status(reselectFileMessage(), true);
        showBatchConfirmation(false);
        progress();
        if (li.hidden) {
          let next = li.nextElementSibling;
          while (next?.hidden) next = next.nextElementSibling;
          next ??= $("shots").querySelector("li:not([hidden])");
          (next?.querySelector("input") ?? remainingOnly).focus();
        }
      });
    });
    progress();
  }
  function accept(p, message) {
    clearFieldError();
    showBatchConfirmation(false);
    pending = null;
    $("import-preview").hidden = true;
    plan = p;
    planChanged();
    render();
    setChecklistStale(false);
    status(message);
    $("plan-heading").focus();
  }
  $("planner").addEventListener("submit", (e) => {
    e.preventDefault();
    try {
      const form = readForm();
      const next = plan
        ? {
            ...form,
            shots: sameShotSelection(form.shots, plan.shots)
              ? plan.shots
              : form.shots,
            title:
              form.title === inputText(plan.title).trim()
                ? plan.title
                : form.title,
            setup: Object.fromEntries(
              FIELDS.map((key) => [
                key,
                form.setup[key] === inputText(plan.setup[key])
                  ? plan.setup[key]
                  : form.setup[key],
              ]),
            ),
            notes:
              form.notes === textareaText(plan.notes) ? plan.notes : form.notes,
          }
        : form;
      if (plan) next.completed = retainedCompletions(plan, next);
      accept(
        next,
        t("Plan built. Export a file to keep it for your next shoot."),
      );
    } catch (error) {
      if (error.field) focusFieldError(error);
      else {
        status(t(error.message), true);
        $("status").focus();
      }
    }
  });
  $("example").addEventListener("click", () => {
    if (
      hasDraft() &&
      !confirm(
        t(
          "Replace the current entries with an example? Export your existing plan first if needed.",
        ),
      )
    )
      return;
    const p = {
      version: 1,
      title: t("Ceramics catalogue — example"),
      products: [t("Blue mug, 250 ml"), t("Sand bowl, medium")],
      shots: ["hero", "detail", "scale"],
      setup: {
        camera: t("Your camera and lens"),
        position: t("Record measured tripod height and distance"),
        light: t("Record window direction and reflector placement"),
        background: t("Neutral backdrop; mark product centre"),
        whiteBalance: t("Record the setting used for the reference image"),
        exposure: t("Record your tested camera settings"),
        crop: t("Square listing; leave space around the item"),
      },
      notes: t("Example only. Replace these notes with your actual setup."),
      completed: [],
    };
    fill(p);
    accept(
      validate(p),
      t("Example loaded. Replace it with your own products and settings."),
    );
  });
  $("import").addEventListener("change", async () => {
    const sequence = ++importSequence;
    const field = $("import");
    const file = field.files[0];
    pending = null;
    $("import-preview").hidden = true;
    if (!file) return;
    const currentRevision = revision;
    try {
      if (file.size > 32768)
        throw Error(t("Choose a shot plan file smaller than 32 KB."));
      const bytes = await file.arrayBuffer();
      if (sequence !== importSequence) return;
      let text;
      try {
        text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      } catch {
        throw Error(t("This shot plan is not valid UTF-8."));
      }
      const candidate = parsePlan(text);
      if (revision !== currentRevision)
        throw Error(
          t(
            "The plan changed while the file was opening. Choose the file again.",
          ),
        );
      pending = { plan: candidate, revision: currentRevision };
      $("import-description").textContent = importDescription(candidate);
      $("import-preview").hidden = false;
      status(
        t(
          "Saved plan checked. Confirm below the file field to replace your entries.",
        ),
      );
      if (document.activeElement === field) $("import-description").focus();
    } catch (error) {
      if (sequence === importSequence) {
        status(
          `${t(error.message)} ${t("Current entries are unchanged.")}`,
          true,
        );
        if (document.activeElement === field) $("status").focus();
      }
    } finally {
      if (sequence === importSequence) $("import").value = "";
    }
  });
  $("apply-import").addEventListener("click", () => {
    if (!pending) return;
    const { plan: p, revision: reviewedRevision } = pending;
    pending = null;
    $("import-preview").hidden = true;
    if (reviewedRevision !== revision) {
      status(
        t(
          "The plan changed while the file was opening. Choose the file again.",
        ),
        true,
      );
      $("import").focus();
      return;
    }
    fill(p);
    accept(p, t("Saved plan opened, including its completion marks."));
  });
  $("cancel-import").addEventListener("click", () => {
    pending = null;
    $("import-preview").hidden = true;
    status(t("Import cancelled. Current entries are unchanged."));
    $("import").focus();
  });
  $("planner").addEventListener("input", (event) => {
    if (invalidControls.has(event.target)) clearFieldError();
    planChanged();
    const importDismissed = dismissStaleImport();
    let message = "";
    if (plan) {
      const stale = !checklistMatchesEntries();
      if (checklistStale !== stale) {
        setChecklistStale(stale);
        message = stale
          ? checklistMessage
          : t("Checklist ready. You can mark shots again.");
      }
    }
    if (importDismissed)
      status([reselectFileMessage(), message].filter(Boolean).join(" "), true);
    else if (message) status(message);
  });
  function inputText(value) {
    return value.replace(/[\r\n]/g, "");
  }
  function textareaText(value) {
    return value.replace(/\r\n?/g, "\n");
  }
  function sameShotSelection(left, right) {
    return (
      left.length === right.length && left.every((shot) => right.includes(shot))
    );
  }
  function matchesForm(form, saved) {
    if (!sameShotSelection(form.shots, saved.shots)) return false;
    const visiblePlan = {
      ...saved,
      // Compare what the form can display, keeping original imported text intact.
      title: inputText(saved.title).trim(),
      setup: Object.fromEntries(
        FIELDS.map((key) => [key, inputText(saved.setup[key])]),
      ),
      notes: textareaText(saved.notes),
    };
    const visibleForm = {
      ...form,
      shots: saved.shots,
      completed: saved.completed,
    };
    return JSON.stringify(visibleForm) === JSON.stringify(visiblePlan);
  }
  const stalePrintMessage =
    "Entries changed. Build the plan again before printing.";
  function requireCurrent(
    staleMessage = "Entries changed. Build the plan again before exporting these edits.",
  ) {
    if (!plan) throw Error(t("Build a plan first."));
    if (!matchesForm(readForm(), plan)) throw Error(t(staleMessage));
  }
  $("export").addEventListener("click", () => {
    try {
      requireCurrent();
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(plan, null, 2) + "\n"], {
          type: "application/json",
        }),
      );
      const a = document.createElement("a");
      a.href = url;
      const words =
        plan.title.normalize("NFC").match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu) ??
        [];
      // Leave room for the extension even on filesystems with a 255-byte name limit.
      const label = Array.from(words.join("-"))
        .slice(0, 48)
        .join("")
        .replace(/-$/, "");
      a.download = label
        ? `scrim-shot-plan-${label}.json`
        : "scrim-shot-plan.json";
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      status(
        t(
          "Download prepared. Keep the JSON file with your reference image for next time.",
        ),
      );
    } catch (e) {
      status(t(e.message), true);
    }
  });
  $("copy").addEventListener("click", async () => {
    const attempt = ++feedbackSequence;
    const planRevision = revision;
    try {
      requireCurrent();
    } catch (error) {
      status(t(error.message), true);
      return;
    }
    const text = remainingOnly?.checked
      ? remainingSummary(plan)
      : summary(plan);
    const focusAtRequest = document.activeElement;
    try {
      await navigator.clipboard.writeText(text);
      if (attempt !== feedbackSequence || planRevision !== revision) return;
      $("manual-copy")?.remove();
      status(t("Checklist copied. Paste it into your own notes or message."));
    } catch {
      if (attempt !== feedbackSequence || planRevision !== revision) return;
      showManualCopy(text, document.activeElement === focusAtRequest);
    }
  });
  $("print").addEventListener("click", () => {
    try {
      requireCurrent(stalePrintMessage);
      window.print();
    } catch (e) {
      status(t(e.message), true);
    }
  });
  function showBatchConfirmation(visible) {
    $("new-batch-confirmation").hidden = !visible;
    $("new-batch").setAttribute("aria-expanded", String(visible));
  }
  $("new-batch").addEventListener("click", () => {
    if (!plan?.completed.length) return;
    showBatchConfirmation(true);
    $("keep-batch-marks").focus();
  });
  $("keep-batch-marks").addEventListener("click", () => {
    showBatchConfirmation(false);
    $("new-batch").focus();
  });
  $("clear-batch-marks").addEventListener("click", () => {
    if ($("new-batch-confirmation").hidden || !plan?.completed.length) return;
    showBatchConfirmation(false);
    plan.completed = [];
    planChanged();
    render();
    $("plan-heading").focus();
    const cleared = t(
      "Completion marks cleared. The shot list and setup are unchanged.",
    );
    status(
      dismissStaleImport() ? `${cleared} ${reselectFileMessage()}` : cleared,
    );
  });
  window.addEventListener(
    "beforeprint",
    () => {
      let warning = "";
      try {
        requireCurrent(stalePrintMessage);
      } catch (error) {
        warning = error.message;
      }
      $("print-warning").textContent = warning;
      document.body.classList.toggle("print-plan-unavailable", warning !== "");
    },
    { signal: listener.signal },
  );
  window.addEventListener(
    "beforeunload",
    (e) => {
      if (hasDraft()) {
        e.preventDefault();
        e.returnValue = "";
      }
    },
    { signal: listener.signal },
  );

  $("planner-workspace")?.removeAttribute("hidden");
  $("planner-unavailable")?.setAttribute("hidden", "");

  const textFields = ["title", "products", "notes", ...FIELDS];
  if (draft) {
    for (const name of textFields) $(name).value = draft.fields[name];
    for (const shot of shotChoices)
      shot.checked = draft.shots.includes(shot.value);
    for (const [i, open] of draft.details.entries()) {
      const details = $("planner").querySelectorAll("details")[i];
      if (details) details.open = open;
    }
    if (remainingOnly) remainingOnly.checked = draft.remainingOnly;
    plan = draft.plan;
    if (plan) {
      render();
      setChecklistStale(!checklistMatchesEntries());
    }
    if (draft.importPlan) {
      pending = { plan: draft.importPlan, revision };
      $("import-description").textContent = importDescription(pending.plan);
      $("import-preview").hidden = false;
    }
  }

  return {
    leave() {
      // Pending asynchronous file/clipboard responses belong to the old controls.
      importSequence++;
      feedbackSequence++;
      revision++;
      listener.abort();
      return {
        fields: Object.fromEntries(
          textFields.map((name) => [name, $(name).value]),
        ),
        shots: shotChoices
          .filter((shot) => shot.checked)
          .map((shot) => shot.value),
        details: [...$("planner").querySelectorAll("details")].map(
          (item) => item.open,
        ),
        plan,
        importPlan: pending?.plan,
        remainingOnly: remainingOnly?.checked ?? false,
      };
    },
    languageUnavailable() {
      status(
        t(
          "Could not open that language. Your entries are still here. Try again.",
        ),
        true,
      );
      $("status").focus();
    },
  };
}

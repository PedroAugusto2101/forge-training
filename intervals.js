"use strict";
const INTERVAL_LABELS = { warmup: "Aquecimento · caminhada", run: "Corrida", walk: "Caminhada", cooldown: "Desaceleração · caminhada" };
function intervalPreset(kind, phase = 0) {
  const speed = kind === "speed";
  return { phase, cycles: phase === 0 ? 4 : 5, runSec: speed ? (phase === 2 ? 30 : 20) : (phase === 2 ? 75 : 60),
    walkSec: speed ? (phase === 2 ? 90 : 100) : (phase === 2 ? 45 : 60),
    runSpeed: speed ? [10, 11, 12][phase] : 9, walkSpeed: speed ? 4 : 4.5, incline: 0, warmupSec: 120, cooldownSec: 120 };
}
function intervalStages(c) {
  const stages = [{ kind: "warmup", cycle: 0, durationSec: c.warmupSec, speed: c.walkSpeed }];
  for (let cycle = 1; cycle <= c.cycles; cycle++) {
    stages.push({ kind: "run", cycle, durationSec: c.runSec, speed: c.runSpeed });
    stages.push({ kind: "walk", cycle, durationSec: c.walkSec, speed: c.walkSpeed });
  }
  stages.push({ kind: "cooldown", cycle: 0, durationSec: c.cooldownSec, speed: c.walkSpeed });
  return stages;
}
function newIntervalTimer(config, now = Date.now()) {
  return { config: clone(config), status: "running", index: 0, cursorAt: now, stageElapsedMs: 0, log: [] };
}
function intervalStageElapsed(t, now = Date.now()) {
  return t.stageElapsedMs + (t.status === "running" ? Math.max(0, now - t.cursorAt) : 0);
}
function intervalTotal(t, now = Date.now()) {
  return t.log.reduce((n, x) => n + x.actualMs, 0) + (["running", "paused"].includes(t.status) ? intervalStageElapsed(t, now) : 0);
}
// Advance from absolute deadlines, including across suspension/reload. No tick counter.
function reconcileInterval(t, now = Date.now()) {
  if (t.status !== "running") return false;
  const stages = intervalStages(t.config);
  let changed = false;
  while (t.index < stages.length) {
    const stage = stages[t.index], deadline = t.cursorAt + stage.durationSec * 1000 - t.stageElapsedMs;
    if (now < deadline) break;
    t.log.push({ ...stage, actualMs: stage.durationSec * 1000, outcome: "completed" });
    t.index++; t.cursorAt = deadline; t.stageElapsedMs = 0; changed = true;
  }
  if (t.index === stages.length) t.status = "completed";
  return changed;
}
function pauseInterval(t, now = Date.now()) {
  reconcileInterval(t, now);
  if (t.status !== "running") return;
  t.stageElapsedMs = intervalStageElapsed(t, now); t.cursorAt = now; t.status = "paused";
}
function resumeInterval(t, now = Date.now()) {
  if (t.status === "paused") { t.cursorAt = now; t.status = "running"; }
}
function advanceInterval(t, stop = false, now = Date.now()) {
  reconcileInterval(t, now);
  if (!["running", "paused"].includes(t.status)) return;
  const stages = intervalStages(t.config), stage = stages[t.index];
  t.log.push({ ...stage, actualMs: Math.min(stage.durationSec * 1000, intervalStageElapsed(t, now)), outcome: stop ? "stopped" : "skipped" });
  t.index++; t.cursorAt = now; t.stageElapsedMs = 0;
  if (stop) t.status = "stopped";
  else if (t.index === stages.length) t.status = "completed";
}
function syncIntervalRecord(e) {
  const t = e.intervalTimer;
  if (t && ["completed", "stopped"].includes(t.status)) {
    e.sets[0].durationSec = intervalTotal(t) / 1000;
    e.sets[0].done = intervalTotal(t) > 0;
    e.intervals = `${t.config.cycles} ciclos previstos · ${t.config.runSec}s corrida / ${t.config.walkSec}s caminhada · ${t.status === "completed" ? "encerrado" : "interrompido"}`;
  }
}
function intervalReady(s, e) {
  return !s.pausedAt && !e.skipped && !s.exercises.some(x =>
    x.id !== e.id && x.intervalTimer && ["running", "paused"].includes(x.intervalTimer.status)) &&
    s.exercises.filter(x => ["Musculação", "Explosão"].includes(x.stage)).every(x => x.skipped || x.sets.every(set => set.done));
}
function intervalConfigForm(e, config) {
  const speed = e.intervalKind === "speed";
  const ranges = speed ? ["10–12 km/h · RPE 7", "11–13 km/h · RPE 7–8", "12–15 km/h · RPE 8–9 como limite, não obrigação"] : ["9–12 km/h · RPE 7–8", "9–12 km/h · RPE 7–8", "9–12 km/h · RPE 7–8"];
  return `<form id="interval-form" class="stack"><label class="field"><span>Fase manual · semanas são referências</span><select id="interval-phase" data-id="${esc(e.id)}">${["Semanas 1–2", "Semanas 3–4", "Semanas 5–8"].map((x, i) => `<option value="${i}" ${config.phase === i ? "selected" : ""}>${x}</option>`).join("")}</select></label><p class="small muted">${speed ? "Esforços curtos e tolerância a velocidades mais altas" : "Resistência e recuperação entre esforços"}. Referência: ${ranges[config.phase]}. Avance apenas conforme recuperação, ausência de dor e segurança. Nenhuma progressão é automática.</p><div class="fields">${[
    ["cycles", "Ciclos", 1, 20, 1], ["runSec", "Corrida (segundos)", 1, 600, 1], ["walkSec", "Caminhada (segundos)", 1, 600, 1],
    ["runSpeed", "Corrida (km/h de referência)", 0.1, 30, 0.1], ["walkSpeed", "Caminhada (km/h de referência)", 0.1, 15, 0.1],
    ["incline", "Inclinação (%) · referência 0–1", 0, 15, 0.5], ["warmupSec", "Aquecimento (segundos)", 1, 600, 1], ["cooldownSec", "Desaceleração (segundos)", 1, 600, 1],
  ].map(([key, label, min, max, step]) => `<label class="field"><span>${label}</span><input name="${key}" type="number" required min="${min}" max="${max}" step="${step}" value="${config[key]}"></label>`).join("")}</div><p class="small muted">Ajuste as velocidades à sua capacidade e à esteira. O app não controla a máquina; o tempo inclui suas transições de velocidade. Sem esforços máximos ou saltos para as laterais. Pause, avance ou encerre quando necessário.</p><p class="small muted">Mantenha o app aberto para acompanhar os avisos. O iOS pode suspender alarmes em segundo plano; o estado será recalculado ao retornar.</p></form>`;
}
function configureIntervals(id, phase) {
  const s = active(), e = s?.exercises.find(e => e.id === id);
  if (!e || e.intervalTimer) return;
  const config = phase === undefined ? clone(e.intervalConfig || prefs().intervalPresets?.[e.intervalKind] || intervalPreset(e.intervalKind)) : intervalPreset(e.intervalKind, phase);
  showModal(e.intervalKind === "speed" ? "Velocidade na esteira" : "Intervalos de resistência", intervalConfigForm(e, config),
    '<button class="btn" data-action="close-modal">Cancelar</button><button class="btn primary" data-action="modal-submit">Salvar configuração</button>', async () => {
      const form = $("#interval-form"); if (!form.reportValidity()) return;
      const values = new FormData(form), next = { phase: Number($("#interval-phase").value) };
      for (const [key, value] of values) next[key] = Number(value);
      e.intervalConfig = next;
      prefs().intervalPresets ||= {}; prefs().intervalPresets[e.intervalKind] = clone(next);
      await persist(); closeModal(); render();
    });
}
function intervalPanel(e, s) {
  if (!e.intervalKind) return "";
  const t = e.intervalTimer, c = t?.config || e.intervalConfig || prefs().intervalPresets?.[e.intervalKind] || intervalPreset(e.intervalKind);
  const total = intervalStages(c).reduce((n, x) => n + x.durationSec, 0);
  if (s.status === "completed") return intervalSummary(e);
  const controls = t && ["running", "paused"].includes(t.status);
  const stage = t ? intervalStages(c)[t.index] : null;
  return `<div class="notice" data-interval-panel="${esc(e.id)}"><h3>${e.intervalKind === "speed" ? "Velocidade · esforços curtos" : "Resistência · intervalos"}</h3><p class="small">${c.cycles} ciclos de ${c.runSec}s / ${c.walkSec}s · ${timeFmt(c.cycles * (c.runSec + c.walkSec) * 1000)} em ciclos<br>Total previsto com aquecimento e desaceleração: ${timeFmt(total * 1000)}</p>${t ? `<p role="status" aria-live="polite">${stage && controls ? `${INTERVAL_LABELS[stage.kind]} · ${stage.cycle ? "ciclo " + stage.cycle + "/" + c.cycles : "preparação / recuperação"} · ${fmt(stage.speed, 1)} km/h` : t.status === "stopped" ? "Intervalos interrompidos · registros preservados" : "Intervalos encerrados"}</p><div class="clock">${stage && controls ? timeFmt(Math.max(0, stage.durationSec * 1000 - intervalStageElapsed(t)) + 999) : "✓"}</div><p class="small">Tempo realizado: ${timeFmt(intervalTotal(t))}${t.status === "paused" ? " · PAUSADO" : ""}</p>` : ""}<div class="row wrap">${!t ? `<button class="btn small" data-action="interval-config" data-id="${esc(e.id)}">Configurar fase e velocidades</button><button class="btn small primary" data-action="interval-start" data-id="${esc(e.id)}" ${intervalReady(s, e) ? "" : "disabled"}>Iniciar intervalos</button>` : controls ? `<button class="btn small" data-action="interval-pause" data-id="${esc(e.id)}" ${s.pausedAt ? "disabled" : ""}>${t.status === "paused" ? "Retomar" : "Pausar"}</button><button class="btn small" data-action="interval-next" data-id="${esc(e.id)}">Avançar etapa</button><button class="btn small" data-action="interval-stop" data-id="${esc(e.id)}">Encerrar</button>` : ""}</div>${!t && !intervalReady(s, e) ? '<p class="small">Conclua ou marque como puladas as séries de musculação e explosão antes da corrida. Retome o treino se estiver pausado.</p>' : ""}<p class="small muted">Velocidades de referência, editáveis antes de iniciar. Avisos com o app aberto; o iOS pode suspendê-los em segundo plano.</p></div>`;
}
function intervalSummary(e) {
  const t = e.intervalTimer; if (!t) return "";
  const runs = t.log.filter(x => x.kind === "run"), runMs = runs.reduce((n, x) => n + x.actualMs, 0);
  return `<details class="small" style="margin:12px 0"><summary>Intervalos: ${runs.filter(x => x.outcome === "completed").length}/${t.config.cycles} corridas completas · ${fmt(runMs / 60000, 1)} min correndo</summary><p>Fase ${t.config.phase + 1} · inclinação ${fmt(t.config.incline, 1)}% · velocidades de referência, sem medição automática</p>${t.log.map(x => `<p>${INTERVAL_LABELS[x.kind]}${x.cycle ? " " + x.cycle : ""}: ${fmt(x.actualMs / 1000, 1)}s · ${fmt(x.speed, 1)} km/h · ${({ completed: "concluída", skipped: "avançada", stopped: "interrompida" })[x.outcome]}</p>`).join("")}</details>`;
}
async function intervalAction(action, id) {
  const s = active(), e = s?.exercises.find(e => e.id === id);
  if (!e?.intervalKind) return;
  if (action === "interval-config") return configureIntervals(id);
  if (action === "interval-start") {
    if (e.intervalTimer || !intervalReady(s, e)) return;
    e.intervalTimer = newIntervalTimer(e.intervalConfig || prefs().intervalPresets?.[e.intervalKind] || intervalPreset(e.intervalKind));
    prefs().restEndsAt = null;
  } else {
    const t = e.intervalTimer; if (!t) return;
    if (action === "interval-pause" && !s.pausedAt) { if (t.status === "running") pauseInterval(t); else resumeInterval(t); }
    if (action === "interval-next") advanceInterval(t);
    if (action === "interval-stop") advanceInterval(t, true);
  }
  syncIntervalRecord(e); await persist(); render();
}
function tickIntervals() {
  const s = active(); if (!s) return;
  let changed = false, finished = false;
  s.exercises.forEach(e => {
    if (!e.intervalTimer) return;
    if (reconcileInterval(e.intervalTimer)) {
      changed = true; syncIntervalRecord(e);
      finished ||= e.intervalTimer.status === "completed";
      if (!document.hidden) { navigator.vibrate?.([100, 60, 100]); toast("Intervalo: " + (INTERVAL_LABELS[intervalStages(e.intervalTimer.config)[e.intervalTimer.index]?.kind] || "concluído")); }
    }
    const el = document.querySelector(`[data-interval-panel="${e.id}"]`);
    if (el) {
      // Do not replace focused controls every second. Only the clock changes between transitions.
      const stage = intervalStages(e.intervalTimer.config)[e.intervalTimer.index];
      if (changed) {
        const focused = el.contains(document.activeElement) ? document.activeElement.dataset.action : null;
        el.outerHTML = intervalPanel(e, s);
        if (focused) document.querySelector(`[data-interval-panel="${e.id}"] [data-action="${focused}"]`)?.focus();
      } else if (["running", "paused"].includes(e.intervalTimer.status)) {
        el.querySelector(".clock").textContent = timeFmt(Math.max(0, stage.durationSec * 1000 - intervalStageElapsed(e.intervalTimer)) + 999);
        const lines = el.querySelectorAll("p.small");
        if (lines[1]) lines[1].textContent = "Tempo realizado: " + timeFmt(intervalTotal(e.intervalTimer)) + (e.intervalTimer.status === "paused" ? " · PAUSADO" : "");
      }
    }
  });
  if (changed) persist();
  if (finished && page === "today") queueMicrotask(render);
}

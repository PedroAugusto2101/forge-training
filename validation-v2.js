"use strict";
// Optional additive fields keep V1 backups and snapshots valid without rewriting them.
function validateV2Records(d, { fail, obj, str, id, num, nullable, boolean, pids }) {
  const optional = (o, key, valid) => o[key] === undefined || valid(o[key]);
  const config = c => obj(c) && Number.isInteger(c.phase) && num(c.phase, 0, 2) &&
    Number.isInteger(c.cycles) && num(c.cycles, 1, 20) &&
    ["runSec", "walkSec", "warmupSec", "cooldownSec"].every(k => Number.isInteger(c[k]) && num(c[k], 1, 600)) &&
    num(c.runSpeed, 0.1, 30) && num(c.walkSpeed, 0.1, 15) && num(c.incline, 0, 15);
  const metadata = x => optional(x, "stage", v => STAGES.includes(v)) &&
    optional(x, "cue", v => str(v)) && optional(x, "superset", v => str(v, 20)) &&
    optional(x, "supersetRest", v => num(v, 0, 3600)) &&
    optional(x, "activityKind", v => ["", "running", "walking"].includes(v)) &&
    optional(x, "intervalKind", v => ["", "speed", "endurance"].includes(v));
  const timer = t => {
    if (!obj(t) || !config(t.config) || !["running", "paused", "completed", "stopped"].includes(t.status) ||
        !Number.isInteger(t.index) || !num(t.index, 0, 42) || !num(t.cursorAt) || !num(t.stageElapsedMs, 0, 600000) ||
        !optional(t, "sessionPaused", boolean) || !Array.isArray(t.log) || t.log.length !== t.index) return false;
    const stages = intervalStages(t.config);
    if (t.index > stages.length || (t.status === "completed" && t.index !== stages.length) ||
        (["running", "paused"].includes(t.status) && (t.index >= stages.length || t.stageElapsedMs >= stages[t.index].durationSec * 1000))) return false;
    return t.log.every((x, i) => obj(x) && x.kind === stages[i].kind && x.cycle === stages[i].cycle &&
      x.durationSec === stages[i].durationSec && x.speed === stages[i].speed && num(x.actualMs, 0, x.durationSec * 1000) &&
      ["completed", "skipped", "stopped"].includes(x.outcome) && (x.outcome !== "completed" || x.actualMs === x.durationSec * 1000));
  };
  for (const p of d.plans) {
    if (!optional(p, "guidance", str) || !optional(p, "durationEstimate", v => str(v, 100)) ||
        !optional(p, "kind", v => ["", "strength", "walking", "football", "recovery"].includes(v)) ||
        !optional(p, "programId", id) || p.items.some(i => !metadata(i))) fail("Metadados do plano inválidos.");
    if (p.items.some(i => i.intervalKind && d.exercises.find(e => e.id === i.exerciseId)?.type !== "running"))
      fail("Intervalos exigem registro de corrida.");
  }
  const pref = d.settings.find(x => x.id === "preferences");
  if (!optional(pref, "programOfferDismissed", boolean) || !optional(pref, "programCatalogVersion", v => ["2.0.0", PROGRAM_VERSION].includes(v)) ||
      !optional(pref, "appliedProgramVersion", v => str(v, 50)) || !optional(pref, "currentProgram", id)) fail("Versão do programa inválida.");
  if (pref.programs !== undefined) {
    if (!Array.isArray(pref.programs) || pref.programs.length > 50 || !pref.programs.length) fail("Catálogo de programas inválido.");
    const ids = new Set();
    for (const p of pref.programs) {
      if (!obj(p) || !id(p.id) || ids.has(p.id) || !str(p.name, 150) || !str(p.version, 50) ||
          !Array.isArray(p.schedule) || p.schedule.length !== 7 || p.schedule.some(id => !pids.has(id))) fail("Agenda do programa inválida.");
      ids.add(p.id);
    }
    if (!ids.has(pref.currentProgram)) fail("Programa atual ausente.");
  }
  if (pref.programCatalogVersion && (!pref.programs || !pref.programs.some(p => p.id === V2_ID))) fail("Catálogo V2 incompleto.");
  if (pref.intervalPresets !== undefined && (!obj(pref.intervalPresets) || Object.entries(pref.intervalPresets).some(([k, v]) =>
    !["speed", "endurance"].includes(k) || !config(v)))) fail("Configuração de intervalos inválida.");
  for (const s of d.sessions) {
    if (!optional(s, "supersetsEnabled", boolean) || !optional(s, "guidance", str) ||
        !optional(s, "durationEstimate", v => str(v, 100))) fail("Metadados da sessão inválidos.");
    let running = 0;
    for (const e of s.exercises) {
      if (!metadata(e) || !optional(e, "performance", v => nullable(v, 1, 10)) || !optional(e, "fatigue", v => nullable(v, 1, 10)) ||
          !optional(e, "intervalConfig", config) || !optional(e, "intervalTimer", timer)) fail("Registro esportivo inválido.");
      if (e.intervalTimer) {
        if (e.type !== "running" || !e.intervalKind) fail("Tipo incompatível com intervalos.");
        if (["running", "paused"].includes(e.intervalTimer.status)) {
          running++;
          if (s.status !== "active" || (s.pausedAt !== null && e.intervalTimer.status === "running")) fail("Estado de intervalo incompatível com a sessão.");
        }
      }
    }
    if (running > 1) fail("Mais de um cronômetro de intervalos ativo.");
  }
}

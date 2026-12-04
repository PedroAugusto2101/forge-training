"use strict";
// Additive content migration. No historical record or existing exercise is edited.
const PROGRAM_VERSION = "2.0.0";
const V2_ID = "athletic-cutting-v2";
const STAGES = ["", "Aquecimento", "Explosão", "Musculação", "Condicionamento", "Recuperação"];
const TRAINING_GUIDANCE = "Programa inicial de 8–12 semanas; reavalie a recuperação após as duas primeiras. Compostos: RIR 2–3, evitando falha sistemática. Isolamentos: RIR 1–2; RIR 0–1 na última série é opcional. Priorize execução, amplitude e controle. Progrida nas repetições antes da carga, sempre manualmente. Reduza séries ou pule exercícios em semanas de menor recuperação. São 56 séries semanais de musculação, sem contar aquecimento, saltos ou cardio. Tempos são estimativas, não limites rígidos. Caminhadas de segunda, quarta e sexta acontecem fora da academia.";

function prepareV2(source, fresh = false) {
  const next = clone(source), pref = next.settings.find(x => x.id === "preferences");
  if (pref.programCatalogVersion === PROGRAM_VERSION) return next;
  const normalize = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const exercise = (key, name, type = "strength", aliases = [], load = type === "strength") => {
    const names = [name, ...aliases].map(normalize);
    let found = next.exercises.find(e => names.includes(normalize(e.name)) && e.type === type && e.loadEnabled === load);
    if (found) return found.id;
    const id = "ex-v2-" + key;
    if (next.exercises.some(e => e.id === id)) throw new Error("Conflito de identificador no programa: " + id);
    next.exercises.push({ id, name, type, category: TYPES[type], instructions: "", loadEnabled: load });
    return id;
  };
  const ex = {
    warmup: exercise("warmup", "Aquecimento geral e específico", "mobility"),
    trot: exercise("trot", "Caminhada e trote leve", "running"),
    mobility: exercise("mobility", "Mobilidade de quadril e tornozelo", "mobility"),
    squat: exercise("squat", "Agachamento livre com barra"),
    bench: exercise("bench", "Supino reto com halteres"),
    row: exercise("row", "Remada baixa na máquina ou polia"),
    rdl: exercise("rdl", "Terra romeno com barra"),
    calf: exercise("calf", "Panturrilha em pé", "strength", ["Panturrilha em pé com halteres"]),
    lateral: exercise("lateral", "Elevação lateral com halteres"),
    wheel: exercise("wheel", "Ab Wheel", "calisthenics"),
    endurance: exercise("endurance", "Corrida intervalada", "running"),
    jump: exercise("jump", "Salto vertical explosivo", "power"),
    press: exercise("press", "Leg press 45°"),
    split: exercise("split", "Agachamento búlgaro com halteres"),
    curl: exercise("curl", "Mesa flexora"),
    thrust: exercise("thrust", "Elevação pélvica", "strength", ["Elevação pélvica com barra"]),
    adductor: exercise("adductor", "Cadeira adutora"),
    seatedCalf: exercise("seated-calf", "Panturrilha sentada", "strength", ["Panturrilha com joelho flexionado"]),
    speed: exercise("speed", "Corrida curta de alta intensidade na esteira", "running"),
    incline: exercise("incline", "Supino inclinado com halteres"),
    pullup: exercise("pullup", "Barra fixa pronada", "calisthenics", ["Barra fixa supinada"], true),
    singleRow: exercise("single-row", "Remada unilateral com halter"),
    shoulder: exercise("shoulder", "Desenvolvimento com halteres"),
    fly: exercise("fly", "Crucifixo na máquina (Peck Deck)"),
    reverseFly: exercise("reverse-fly", "Crucifixo inverso na máquina"),
    biceps: exercise("biceps", "Rosca martelo", "strength", ["Rosca direta"]),
    triceps: exercise("triceps", "Tríceps na polia"),
    walk: exercise("walk", "Caminhada ao ar livre", "running"),
    footballWarmup: exercise("football-warmup", "Aquecimento progressivo", "mobility"),
    football: exercise("football", "Futebol de campo", "football"),
    cooldown: exercise("cooldown", "Caminhada de desaceleração", "running"),
    optionalMobility: exercise("optional-mobility", "Mobilidade opcional", "mobility"),
  };
  const item = (key, sets, target, rest = 0, extra = {}) => ({ exerciseId: ex[key], sets, target, rest, stage: "Musculação", ...extra });
  const warmup = () => item("warmup", 1, "≈ 5 min + séries preparatórias quando necessário", 0, { stage: "Aquecimento" });
  const walk = target => item("walk", 1, target, 0, { stage: "Recuperação", activityKind: "walking" });
  const isolation = "Isolamento: RIR 1–2. Última série em RIR 0–1 é opcional.";
  const compound = "Composto: RIR 2–3. Evite falha sistemática.";
  const plan = (day, name, subtitle, durationEstimate, items, kind = "strength") => {
    const id = "plan-v2-" + day;
    if (next.plans.some(p => p.id === id)) throw new Error("Conflito de identificador no programa: " + id);
    next.plans.push({ id, name, subtitle, durationEstimate, kind, programId: V2_ID, guidance: TRAINING_GUIDANCE,
      items: items.map((x, i) => ({ id: id + "-item-" + i, cue: x.stage === "Musculação" ? compound : "", ...x })) });
    return id;
  };
  const schedule = [
    plan(0, "Full Body + Endurance", "Força geral, preservação muscular e resistência entre esforços", "55–65 min", [
      warmup(), item("squat", 3, "6–8 reps", 150), item("bench", 3, "6–10 reps", 120),
      item("row", 3, "8–12 reps", 90), item("rdl", 3, "8–10 reps", 120),
      item("calf", 2, "12–15 reps", 60, { cue: isolation, superset: "A", supersetRest: 60 }),
      item("lateral", 2, "12–15 reps", 60, { cue: isolation, superset: "A", supersetRest: 60 }),
      item("wheel", 2, "8–12 reps", 60),
      item("endurance", 1, "4–5 ciclos · progressão manual", 0, { stage: "Condicionamento", intervalKind: "endurance", activityKind: "running", cue: "Após a musculação. Resistência e recuperação entre esforços. Corrida RPE 7–8; referência 9–12 km/h; caminhada 4,5–6 km/h; inclinação 0–1%. Inclua caminhada breve antes e depois." }),
    ]),
    plan(1, "Active Recovery", "Caminhada leve a moderada ao ar livre · sem musculação", "60 min", [walk("60 min · leve a moderada")], "recovery"),
    plan(2, "Lower Body Athletic + Speed", "Força, hipertrofia, potência e tolerância a velocidades mais altas", "60–65 min", [
      item("trot", 1, "3 min", 0, { stage: "Aquecimento" }),
      item("mobility", 1, "2 min", 0, { stage: "Aquecimento" }),
      item("jump", 3, "3 saltos", 90, { stage: "Explosão", cue: "Máxima intenção de explosão com controle e aterrissagem estável. Não vá até a fadiga. Interrompa em caso de dor ou perda da qualidade do movimento." }),
      item("press", 3, "8–10 reps", 120),
      item("split", 2, "8 repetições por perna", 90, { cue: compound + " Faça 8 repetições em cada perna por série; não duplique automaticamente a carga no registro." }),
      item("curl", 3, "8–12 reps", 90, { cue: isolation }),
      item("thrust", 2, "8–12 reps · opcional", 90, { cue: "Pode pular se faltar tempo ou a recuperação for insuficiente. " + compound }),
      item("adductor", 3, "12–15 reps", 60, { cue: isolation }),
      item("seatedCalf", 3, "12–20 reps", 60, { cue: isolation }),
      item("speed", 1, "4–5 ciclos curtos · progressão manual", 0, { stage: "Condicionamento", intervalKind: "speed", activityKind: "running", cue: "Obrigatoriamente após a musculação. Esforços curtos de alta intensidade; não são equivalentes integrais a sprints em campo. Sem esforço máximo. Considere aceleração e desaceleração da esteira; reduza a velocidade pelos controles, sem saltar para as laterais. Caminhada 4–5 km/h; inclinação 0–1%. Inclua 1–2 min progressivos antes e desaceleração depois. Interrompa por dor, insegurança ou perda de qualidade." }),
    ]),
    plan(3, "Active Recovery", "Caminhada leve a moderada · priorize a recuperação", "60 min", [walk("60 min · leve a moderada")], "recovery"),
    plan(4, "Upper Body Hypertrophy", "Força e hipertrofia dos membros superiores · pernas preservadas para sábado", "55–65 min", [
      warmup(), item("incline", 3, "8–12 reps", 120),
      item("pullup", 3, "6–10 reps", 120, { cue: "Pegada pronada ou supinada; mantenha uma convenção para comparar. " + compound }),
      item("singleRow", 2, "8–12 reps", 90), item("shoulder", 2, "8–10 reps", 90),
      item("fly", 2, "10–15 reps", 60, { cue: isolation }),
      item("lateral", 2, "12–15 reps", 60, { cue: isolation, superset: "A", supersetRest: 60 }),
      item("reverseFly", 2, "12–15 reps", 60, { cue: isolation, superset: "A", supersetRest: 60 }),
      item("biceps", 3, "10–12 reps", 60, { cue: "Rosca direta ou martelo. " + isolation, superset: "B", supersetRest: 60 }),
      item("triceps", 3, "10–12 reps", 60, { cue: isolation, superset: "B", supersetRest: 60 }),
    ]),
    plan(5, "Football Performance", "Aquecimento progressivo, partida e desaceleração", "Duração real da partida", [
      item("footballWarmup", 1, "8–10 min", 0, { stage: "Aquecimento" }),
      item("football", 1, "Duração real · campos opcionais", 0, { stage: "Condicionamento" }),
      item("cooldown", 1, "3–5 min", 0, { stage: "Recuperação", activityKind: "walking" }),
    ], "football"),
    plan(6, "Recovery", "Recuperação sem metas obrigatórias · passeios leves com cachorro são bem-vindos", "Duração livre", [
      walk("Caminhada leve · duração livre"),
      item("optionalMobility", 1, "5–10 min · opcional", 0, { stage: "Recuperação" }),
    ], "recovery"),
  ];
  plan("walk", "Caminhada independente", "Atividade adicional, registrada separadamente do treino principal", "Duração livre", [walk("Até 60 min ou duração desejada · leve a moderada")], "walking");
  pref.programs = [
    { id: "legacy", name: "Rotina anterior / personalizada", version: "1", schedule: clone(pref.schedule) },
    { id: V2_ID, name: "Athletic Cutting V2", version: PROGRAM_VERSION, schedule },
  ];
  pref.currentProgram = fresh ? V2_ID : "legacy";
  pref.appliedProgramVersion = fresh ? PROGRAM_VERSION : "1";
  pref.programCatalogVersion = PROGRAM_VERSION;
  pref.programOfferDismissed = fresh;
  if (fresh) pref.schedule = clone(schedule);
  return next;
}

function defaults() { return prepareV2(legacyDefaults(), true); }

async function applyProgram(id) {
  if (databaseBusy) return false;
  if (active()) { toast("Finalize a sessão ativa antes de trocar o programa."); return false; }
  if (storageFailed || tabConflict || recoveryData) { toast("Resolva o aviso de armazenamento antes de trocar o programa."); return false; }
  const next = prepareV2(data), p = next.settings.find(x => x.id === "preferences");
  const selected = p.programs.find(x => x.id === id);
  if (!selected) throw new Error("Programa indisponível.");
  const previous = p.programs.find(x => x.id === p.currentProgram);
  if (previous) previous.schedule = clone(p.schedule);
  p.schedule = clone(selected.schedule);
  p.currentProgram = selected.id;
  p.appliedProgramVersion = selected.version;
  p.programOfferDismissed = true;
  validateBackup({ app: "FORGE", version: BACKUP_VERSION, data: next });
  if (!(await replaceData(next))) return false;
  closeModal(); render(); toast("Programa aplicado. Seu histórico foi preservado.");
  return true;
}

function programOffer() {
  const p = prefs();
  if (!p || p.programOfferDismissed || recoveryData) return "";
  return `<section class="notice"><h3>Conheça o Athletic Cutting V2</h3><p>3 dias de musculação. Treinos de aproximadamente 60 minutos. Corrida intervalada e velocidade na esteira. Caminhadas e futebol. Histórico preservado.</p><div class="row wrap"><button data-action="export">Exportar backup</button><button data-action="program-confirm" data-id="${V2_ID}" ${active() ? "disabled" : ""}>Aplicar novo programa</button><button data-action="program-dismiss">Manter rotina atual</button></div>${active() ? "Finalize a sessão ativa para aplicar o programa." : ""}</section>`;
}

function programSettings() {
  return `<section class="card" style="margin-bottom:16px"><h2>Programa de treinamento</h2><p class="small muted">FORGE ${APP_VERSION} · ${esc(prefs().programs?.find(p => p.id === prefs().currentProgram)?.name || "Rotina atual")}<br>Trocar a agenda preserva os planos editados e todas as sessões.</p><div class="row wrap" style="margin-top:16px">${(prefs().programs || [{ id: V2_ID, name: "Athletic Cutting V2" }]).map(p => `<button class="btn small" data-action="program-confirm" data-id="${esc(p.id)}" ${active() ? "disabled" : ""}>${esc(p.name)}</button>`).join("")}</div>${active() ? '<p class="small muted">Finalize a sessão ativa para trocar o programa.</p>' : ""}<details style="margin-top:16px"><summary>Orientações do Athletic Cutting V2</summary><p class="small muted">${TRAINING_GUIDANCE}</p></details></section>`;
}

function planContext(p) {
  return `${p.durationEstimate ? `<p class="small muted" style="margin:12px 0">Estimativa: ${esc(p.durationEstimate)}${p.kind === "strength" ? " · caminhada adicional fora da academia" : ""}</p>` : ""}${p.guidance ? `<details class="small muted" style="margin:12px 0"><summary>Orientações do programa</summary><p>${esc(p.guidance)}</p></details>` : ""}`;
}

function stageHeading(items, i) {
  const item = items[i];
  return item.stage && (i === 0 || items[i - 1].stage !== item.stage)
    ? `<h2 class="eyebrow lime" style="padding:16px 12px">${esc(item.stage)}</h2>` : "";
}

function supersetRestFor(s, e, set) {
  if (!s.supersetsEnabled || !e.superset) return e.rest;
  const index = e.sets.indexOf(set);
  const group = s.exercises.filter(x => x.superset === e.superset && !x.skipped);
  return group.every(x => !x.sets[index] || x.sets[index].done) ? (e.supersetRest ?? 60) : 0;
}

function footballFields(e, s) {
  if (e.type !== "football") return "";
  return `<div class="fields" style="margin:16px 0">${[["performance", "Desempenho (1–10, opcional)"], ["fatigue", "Fadiga física (1–10, opcional)"]].map(([key, label]) => `<label class="field"><span>${label}</span><input type="number" min="1" max="10" step="1" value="${e[key] ?? ""}" data-session="${esc(s.id)}" data-ex="${esc(e.id)}" data-exkey="${key}"></label>`).join("")}</div>`;
}

function weeklySports() {
  const dates = weekDates().map(d => localDate(d));
  const sessions = completed().filter(s => dates.includes(s.localDate));
  const resistance = e => ["strength", "calisthenics"].includes(e.type) && (!e.stage || e.stage === "Musculação");
  let walk = 0, run = 0;
  sessions.flatMap(s => s.exercises).forEach(e => {
    if (e.intervalTimer) {
      if (!e.sets[0]?.done) return;
      e.intervalTimer.log.forEach(x => { if (x.kind === "run") run += x.actualMs / 60000; else walk += x.actualMs / 60000; });
    } else if (e.type === "running") {
      const minutes = e.sets.filter(x => x.done).reduce((n, x) => n + (x.durationSec || 0) / 60, 0);
      if (e.activityKind === "walking" || (!e.activityKind && /caminhada|passeio/i.test(e.name) && !/trote/i.test(e.name))) walk += minutes;
      else if (e.activityKind === "running" || /corrida/i.test(e.name)) run += minutes;
    }
  });
  const lifting = new Set(sessions.filter(s => s.exercises.some(e => resistance(e) && exDone(e))).map(s => s.localDate)).size;
  const football = sessions.filter(s => s.exercises.some(e => e.type === "football" && exDone(e))).length;
  const target = prefs().schedule.filter(id => data.plans.find(p => p.id === id)?.items.some(i => resistance({ ...getEx(i.exerciseId), stage: i.stage }))).length;
  const volume = sessions.flatMap(s => s.exercises).filter(e => e.exerciseId === chartExercise && resistance(e));
  return `<div class="metrics" style="margin-bottom:24px">${metric(lifting, "Dias de musculação nesta semana", target + " previstos · recuperação não é falta")}${metric(fmt(walk, 1) + " min", "Caminhada nesta semana")}${metric(fmt(run, 1) + " min", "Corrida nesta semana")}${metric(football, "Sessões de futebol nesta semana")}${metric(weightText(volume.reduce((n, e) => n + sessionVolume({ exercises: [e] }), 0)), "Volume semanal do exercício selecionado")}${metric(volume.reduce((n, e) => n + e.sets.filter(x => x.done).length, 0), "Séries diretas do exercício nesta semana")}</div><p class="small muted" style="margin-bottom:20px">Saltos e cardio não entram no volume em kg. Séries indiretas não são somadas como diretas. Intervalos separam corrida e caminhada pelos tempos registrados; cardio antigo sem separação mantém seu total original abaixo.</p>`;
}

// Existing V1 reset remains available only as an explicit, separately confirmed action.
async function restoreLegacyDefaults() {
  if (active() || databaseBusy || storageFailed || tabConflict || recoveryData) {
    toast("Finalize a sessão e resolva avisos de armazenamento antes de restaurar."); return false;
  }
  const next = clone(data), original = legacyDefaults(), p = next.settings.find(x => x.id === "preferences");
  for (const key of ["plans", "exercises"]) {
    const records = new Map(next[key].map(x => [x.id, x]));
    original[key].forEach(x => records.set(x.id, x)); next[key] = [...records.values()];
  }
  const previous = p.programs?.find(x => x.id === p.currentProgram);
  if (previous) previous.schedule = clone(p.schedule);
  const legacy = p.programs?.find(x => x.id === "legacy");
  if (legacy) legacy.schedule = clone(original.settings[0].schedule);
  p.schedule = clone(original.settings[0].schedule); p.currentProgram = "legacy"; p.appliedProgramVersion = "1";
  validateBackup({ app: "FORGE", version: BACKUP_VERSION, data: next });
  if (!(await replaceData(next))) return false;
  closeModal(); render(); toast("Padrões V1 restaurados. Histórico e planos V2 preservados."); return true;
}

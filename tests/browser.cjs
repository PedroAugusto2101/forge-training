/* Synthetic data only. Run: PLAYWRIGHT_MODULE=... CHROME_PATH=... node tests/browser.cjs */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { execFileSync } = require('node:child_process');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
const v1 = name => execFileSync('git', ['show', `${process.env.FORGE_V1_REF || '776dd7a'}:${name}`], { cwd: root });
let upgradeRelease = 1, browser, server, passed = 0;
const errors = [];
const records = rows => [...rows].sort((a, b) => a.id.localeCompare(b.id));
const equalData = (a, b) => { for (const key of ['exercises', 'plans', 'sessions', 'measures', 'settings']) assert.deepEqual(records(a[key]), records(b[key]), key); };
const report = name => console.log(`PASS ${++passed}: ${name}`);
const ready = p => p.waitForFunction(() => document.querySelector('#app h1') && document.querySelector('#save-status').textContent.includes('salvo') || document.querySelector('#save-status')?.textContent.includes('Salvo'));
async function reload(p) { await p.evaluate(() => saveChain); await p.reload(); await ready(p); }
async function submit(p) { await p.locator('[data-action="modal-submit"]').click(); await p.evaluate(() => saveChain); }
async function check(name, fn) { await fn(); report(name); }
async function run() {
  server = http.createServer((req, res) => {
    let pathname = new URL(req.url, 'http://localhost').pathname;
    let file = pathname.replace(/^\/(app|upgrade)\//, '') || 'index.html';
    if (!file || file.endsWith('/')) file += 'index.html';
    if (!['index.html', 'sw.js', 'manifest.webmanifest', 'program-v2.js', 'intervals.js', 'validation-v2.js'].includes(file) && !/^icons\/[a-z0-9-]+\.png$/.test(file)) { res.writeHead(404); return res.end(); }
    try {
      const body = pathname.startsWith('/upgrade/') && upgradeRelease === 1 ? v1(file) : fs.readFileSync(path.join(root, file));
      res.writeHead(200, { 'Content-Type': file.endsWith('.js') ? 'application/javascript' : file.endsWith('.png') ? 'image/png' : file.endsWith('.webmanifest') ? 'application/manifest+json' : 'text/html', 'Cache-Control': 'no-store' });
      res.end(body);
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', acceptDownloads: true });
  const page = await context.newPage(); page.on('pageerror', e => errors.push(e.message));
  await page.goto(base + '/app/'); await ready(page);
  await check('Fresh install, stable IDs, schema 1 and 18 + 16 + 22 resistance sets', async () => {
    const result = await page.evaluate(() => ({ error: storageFailed, db: db.name, version: db.version, program: prefs().currentProgram,
      counts: [0, 2, 4].map(i => getPlan(i).items.filter(x => x.stage === 'Musculação').reduce((n, x) => n + x.sets, 0)),
      sessions: data.sessions.length, valid: !!validateBackup({ app: 'FORGE', version: 2, data }) }));
    assert.equal(result.error, false); assert.equal(result.db, 'forge-training-log'); assert.equal(result.version, 1);
    assert.equal(result.program, 'athletic-cutting-v2'); assert.deepEqual(result.counts, [18, 16, 22]); assert.equal(result.sessions, 0); assert.ok(result.valid);
  });
  await check('Weekly schedule and home screen show four rest days without logging actions', async () => {
    const result = await page.evaluate(() => {
      const today = dayIndex(new Date());
      const original = prefs().schedule[today];
      const rest = [1, 3, 5, 6].map(day => getPlan(day));
      try {
        return {
          rest: rest.map(plan => {
            prefs().schedule[today] = plan.id;
            const view = document.createElement('div');
            view.innerHTML = renderToday();
            return isRestDay(plan) && !view.querySelector('[data-action="start"]');
          }),
          monday: data.plans.find(p => p.id === 'plan-v2-0').items.some(i => i.stage === 'Condicionamento'),
          wednesday: data.plans.find(p => p.id === 'plan-v2-2').items.map(i => getEx(i.exerciseId).name),
        };
      } finally { prefs().schedule[today] = original; }
    });
    assert.deepEqual(result.rest, [true, true, true, true]);
    assert.equal(result.monday, false);
    assert.ok(result.wednesday.includes('Leg press horizontal sentado'));
    assert.ok(!result.wednesday.some(name => /salto|45°/i.test(name)));
    assert.ok(result.wednesday.at(-1).includes('Corrida'));
  });
  await check('All pages responsive at 390px and 320px; desktop; no horizontal overflow', async () => {
    for (const width of [390, 320, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      for (const name of ['today', 'week', 'history', 'progress', 'settings']) {
        await page.evaluate(name => { page = name; render(); }, name);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${name} at ${width}`);
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await page.screenshot({ path: '/tmp/forge-v2-settings.png' });
  });
  await check('Manual phase selection, correct prescriptions, no calendar-based increase', async () => {
    const result = await page.evaluate(() => ['endurance', 'speed'].map(kind => [0, 1, 2].map(p => {
      const c = intervalPreset(kind, p); return [c.cycles, c.runSec, c.walkSec, c.runSpeed];
    })));
    assert.deepEqual(result, [[[4, 60, 60, 9], [5, 60, 60, 9], [5, 75, 45, 9]], [[4, 20, 100, 10], [5, 20, 100, 11], [5, 30, 90, 12]]]);
  });
  await check('Timestamp countdown, pause/resume, skipping, stopping, suspension and no drift', async () => {
    await page.evaluate(() => {
      const ok = (test, message) => { if (!test) throw new Error(message); };
      const c = { ...intervalPreset('speed'), cycles: 2, warmupSec: 2, cooldownSec: 2, runSec: 3, walkSec: 4 };
      const t = newIntervalTimer(c, 1000);
      reconcileInterval(t, 4500); ok(t.index === 1 && intervalStageElapsed(t, 4500) === 1500, 'deadline');
      pauseInterval(t, 4500); ok(intervalStageElapsed(t, 9000) === 1500, 'pause');
      resumeInterval(t, 10000); reconcileInterval(t, 11500); ok(t.index === 2, 'resume');
      advanceInterval(t, false, 12500); ok(t.log.at(-1).actualMs === 1000 && t.log.at(-1).outcome === 'skipped', 'skip');
      advanceInterval(t, true, 13000); ok(t.status === 'stopped' && intervalTotal(t) === 6500, 'stop total');
      const full = newIntervalTimer(c, 1000); reconcileInterval(full, 1000000);
      ok(full.status === 'completed' && intervalTotal(full) === 18000 && full.log.length === 6, 'suspension bounded');
      ok(!reconcileInterval(full, 2000000) && full.log.length === 6, 'idempotent finish');
    });
  });
  await check('Workout input, optional supersets and resistance volume exclude jumps/cardio', async () => {
    await page.evaluate(() => startSession('plan-v2-0'));
    const firstLoad = page.locator('[data-key="load"]').first(); await firstLoad.fill('40');
    await page.locator('[data-key="reps"]').first().fill('8'); await page.locator('[data-key="rpe"]').first().fill('7');
    await page.locator('[data-action="toggle-set"]').nth(1).click();
    await page.evaluate(async () => {
      const s = active(), e = s.exercises.find(e => e.superset);
      s.supersetsEnabled = true; e.sets[0].done = true;
      if (supersetRestFor(s, e, e.sets[0]) !== 0) throw new Error('premature pair rest');
      s.exercises.filter(x => x.superset === e.superset).forEach(x => x.sets[0].done = true);
      if (supersetRestFor(s, e, e.sets[0]) !== 60) throw new Error('pair rest absent');
      s.supersetsEnabled = false;
      if (supersetRestFor(s, e, e.sets[0]) !== e.rest) throw new Error('traditional rest');
      const jump = { type: 'power', sets: [{ done: true, reps: 3, load: 100 }] };
      if (sessionVolume({ exercises: [jump] }) !== 0) throw new Error('jump volume');
      await persist();
    });
    assert.equal(await page.evaluate(() => sessionVolume(active())), 320);
  });
  await check('Intervals cannot start before resistance work; editable configuration in UI', async () => {
    await page.locator('[data-action="finish"]').click(); await submit(page);
    await page.locator('[data-action="close-modal"]').last().click();
    await page.evaluate(() => startSession('plan-v2-2'));
    assert.equal(await page.evaluate(() => active().exercises.find(e => e.intervalKind).instructions.includes('6 a 8 ciclos')), false);
    assert.equal(await page.evaluate(() => getEx('ex-2-1').instructions.includes('6 a 8 ciclos')), true);
    assert.equal(await page.locator('[data-action="interval-start"]').isDisabled(), true);
    await page.locator('[data-action="interval-config"]').click();
    await page.locator('#interval-phase').selectOption('2');
    assert.equal(await page.locator('[name="runSec"]').inputValue(), '30');
    await page.locator('[name="runSpeed"]').fill('10.5');
    await page.locator('[name="warmupSec"]').fill('2'); await page.locator('[name="cooldownSec"]').fill('2');
    await submit(page);
    await page.evaluate(async () => { active().exercises.filter(e => ['Musculação', 'Explosão'].includes(e.stage)).forEach(e => e.skipped = true); await persist(); render(); });
    await page.locator('[data-action="interval-start"]').click();
    await page.waitForTimeout(2200);
    assert.equal(await page.evaluate(() => active().exercises.find(e => e.intervalTimer).intervalTimer.config.runSpeed), 10.5);
  });
  await check('Interval pause survives reload; session pause/resume and history persist', async () => {
    await page.locator('[data-action="interval-pause"]').click();
    const before = await page.evaluate(() => clone(data));
    await reload(page);
    equalData(await page.evaluate(() => clone(data)), before);
    await page.locator('[data-action="interval-pause"]').click();
    await page.locator('[data-action="pause"]').click();
    assert.equal(await page.evaluate(() => active().exercises.find(e => e.intervalTimer).intervalTimer.status), 'paused');
    await page.locator('[data-action="pause"]').click();
    await page.locator('[data-action="interval-next"]').click();
    await page.locator('[data-action="interval-stop"]').click();
    await page.locator('[data-action="finish"]').click(); await submit(page);
    await page.locator('[data-action="close-modal"]').last().click();
    assert.equal(await page.evaluate(() => completed()[0].exercises.find(e => e.intervalTimer).sets[0].done), true);
  });
  await check('Independent walk, multiple completed activities on same date, saved speed/distance/RPE', async () => {
    const original = await page.evaluate(() => clone(completed()[0]));
    await page.evaluate(() => startSession('plan-v2-walk'));
    await page.locator('[data-key="durationSec"]').fill('60'); await page.locator('[data-key="distance"]').fill('5'); await page.locator('[data-key="rpe"]').fill('4');
    await page.locator('summary').filter({ hasText: 'Notas e detalhes' }).click();
    await page.locator('[data-exkey="speed"]').fill('5'); await page.locator('[data-action="toggle-set"]').click();
    await page.locator('[data-action="finish"]').click(); await submit(page);
    await page.locator('[data-action="close-modal"]').last().click();
    const result = await page.evaluate(id => ({ original: data.sessions.find(s => s.id === id), count: completed().length, walk: completed()[0] }), original.id);
    assert.deepEqual(result.original, original); assert.equal(result.count, 3); assert.equal(result.walk.localDate, original.localDate);
    assert.equal(result.walk.exercises[0].sets[0].durationSec, 3600); assert.equal(result.walk.exercises[0].speed, 5);
  });
  await check('Football optional performance/fatigue; Sunday recovery; weekly sports metrics', async () => {
    await page.evaluate(() => startSession('plan-5'));
    await page.locator('[data-exkey="performance"]').fill('8'); await page.locator('[data-exkey="fatigue"]').fill('6');
    await page.locator('[data-action="finish"]').click(); await submit(page);
    assert.ok(await page.locator('#modal').textContent().then(x => x.includes('Desempenho: 8/10') && x.includes('Fadiga física: 6/10')));
    await page.locator('[data-action="close-modal"]').last().click();
    await page.evaluate(() => { page = 'progress'; render(); });
    assert.ok((await page.locator('#app').textContent()).includes('60'));
    assert.ok(await page.evaluate(() => getPlan(6).kind === 'recovery' && !getPlan(6).items.some(i => getEx(i.exerciseId).type === 'strength')));
  });
  let backup;
  await check('V2 export is a downloadable, validated backup; rejected malformed additive fields', async () => {
    const downloadPromise = page.waitForEvent('download'); await page.evaluate(() => exportData());
    const download = await downloadPromise; backup = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
    assert.equal(backup.version, 2); assert.equal(backup.schemaVersion, 1); assert.equal(backup.appVersion, '2.1.0');
    await page.evaluate(raw => {
      validateBackup(raw);
      const bad = clone(raw); bad.data.sessions.find(s => s.exercises.some(e => e.intervalTimer)).exercises.find(e => e.intervalTimer).intervalTimer.config.runSec = -1;
      try { validateBackup(bad); } catch { return; } throw new Error('invalid interval accepted');
    }, backup);
  });
  await check('V2 backup replacement and reload restore all stores exactly', async () => {
    await page.evaluate(raw => readImport(new File([JSON.stringify(raw)], 'synthetic-v2.json', { type: 'application/json' })), backup);
    await page.locator('#import-mode').selectOption('replace'); await submit(page);
    await submit(page); await reload(page);
    equalData(await page.evaluate(() => clone(data)), backup.data);
  });
  await check('Offline reload preserves data and all V2 scripts in scoped cache', async () => {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await context.setOffline(true); await reload(page);
    equalData(await page.evaluate(() => clone(data)), backup.data);
    await context.setOffline(false);
  });
  // Independent context boots the actual committed V1 HTML/SW before upgrading the same URL.
  const oldContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const old = await oldContext.newPage(); old.on('pageerror', e => errors.push(e.message));
  await old.goto(base + '/upgrade/'); await old.waitForLoadState('networkidle'); await ready(old); await old.waitForFunction(() => !!navigator.serviceWorker.controller);
  let legacy;
  await check('Synthetic V1 includes history, loads, custom exercise/plan, measures, preferences and active session', async () => {
    legacy = await old.evaluate(async () => {
      data.exercises.push({ id: 'custom-ex', name: 'Exercício QA', type: 'strength', category: 'QA', instructions: 'Sintético', loadEnabled: true });
      data.plans.push({ id: 'custom-plan', name: 'Plano QA', subtitle: 'Sintético', items: [{ id: 'custom-item', exerciseId: 'custom-ex', sets: 2, target: '8', rest: 90 }] });
      prefs().schedule[1] = 'custom-plan'; prefs().unit = 'lb'; prefs().defaultRest = 75;
      data.measures.push({ id: 'qa-weight', date: localDate(), weight: 75 });
      await startSession('plan-0');
      let s = active(); s.startedAt -= 3600000; s.endedAt = Date.now(); s.status = 'completed'; s.exercises[0].sets[0] = { ...s.exercises[0].sets[0], load: 60, reps: 8, rpe: 7, done: true };
      await persist(); await startSession('plan-1'); active().pausedAt = Date.now(); await persist();
      return clone(data);
    });
    assert.equal(legacy.sessions.length, 2);
  });
  await check('Real waiting Service Worker blocks update during active V1 workout', async () => {
    await old.evaluate(() => caches.open('unrelated-app-cache').then(c => c.put('./keep', new Response('preserve'))));
    upgradeRelease = 2;
    await old.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); });
    await old.waitForFunction(() => !!waitingWorker);
    assert.equal(await old.locator('[data-action="apply-update"]').count(), 0);
    await reload(old);
    equalData(await old.evaluate(() => clone(data)), legacy);
  });
  await check('Explicit SW activation loads V2, preserves V1 data and other apps caches', async () => {
    await old.evaluate(async () => { const s = active(); const now = Date.now(); s.pausedMs += now - s.pausedAt; s.pausedAt = null; s.endedAt = now; s.status = 'completed'; await persist(); render(); });
    legacy = await old.evaluate(() => clone(data));
    await old.waitForFunction(() => !!waitingWorker);
    await old.locator('[data-action="apply-update"]').click();
    await old.waitForFunction(() => typeof APP_VERSION !== 'undefined' && APP_VERSION === '2.1.0'); await ready(old);
    const upgraded = await old.evaluate(() => clone(data));
    for (const key of ['sessions', 'measures']) assert.deepEqual(records(upgraded[key]), records(legacy[key]));
    for (const key of ['exercises', 'plans']) for (const record of legacy[key]) assert.deepEqual(upgraded[key].find(x => x.id === record.id), record);
    for (const [key, value] of Object.entries(legacy.settings[0])) assert.deepEqual(upgraded.settings[0][key], value);
    assert.equal(await old.evaluate(() => caches.has('unrelated-app-cache')), true);
    assert.ok((await old.locator('#update-banner').textContent()).includes('Conheça o Athletic Cutting V2'));
  });
  await check('Decline survives reload; later application in Settings preserves previous schedule', async () => {
    await old.locator('[data-action="program-dismiss"]').click(); await reload(old);
    assert.equal(await old.locator('[data-action="program-dismiss"]').count(), 0);
    await old.locator('[data-page="settings"]').click();
    await old.locator('[data-action="program-confirm"][data-id="athletic-cutting-v2"]').click(); await submit(old);
    assert.equal(await old.evaluate(() => prefs().appliedProgramVersion), '2.1.0');
    await old.evaluate(() => applyProgram('legacy'));
    assert.deepEqual(await old.evaluate(() => prefs().schedule), legacy.settings[0].schedule);
    await old.evaluate(() => applyProgram('athletic-cutting-v2'));
  });
  await check('Idempotent content migration preserves manual V2 edits, reuses IDs and creates no duplicates', async () => {
    await old.evaluate(async () => { getPlan(0).name = 'V2 editada QA'; getPlan(0).items[1].sets = 2; await persist(); });
    const expected = await old.evaluate(() => clone(data));
    await reload(old);
    equalData(await old.evaluate(() => clone(data)), expected);
    assert.ok(await old.evaluate(() => {
      const once = prepareV2(data); return JSON.stringify(once) === JSON.stringify(prepareV2(once)) &&
        getPlan(0).items[1].exerciseId === 'ex-0-0' && getPlan(0).items[2].exerciseId === 'ex-1-1' &&
        new Set(data.plans.map(x => x.id)).size === data.plans.length && new Set(data.exercises.map(x => x.id)).size === data.exercises.length;
    }));
  });
  await check('V1 import merge keeps custom data and edited V2 catalog; replacement reoffers migration', async () => {
    const raw = { app: 'FORGE', version: 1, data: legacy };
    for (const mode of ['merge', 'replace']) {
      await old.evaluate(raw => readImport(new File([JSON.stringify(raw)], 'synthetic-v1.json')), raw);
      await old.locator('#import-mode').selectOption(mode); await submit(old); await submit(old);
      assert.deepEqual(records(await old.evaluate(() => data.sessions)), records(legacy.sessions));
      if (mode === 'merge') assert.equal(await old.evaluate(() => data.plans.find(x => x.id === 'plan-v2-0').name), 'V2 editada QA');
      assert.ok(await old.evaluate(() => !!getEx('custom-ex') && !!data.plans.find(p => p.id === 'custom-plan')));
    }
  });
  await check('Active V1 backup imported into V2 remains byte-equivalent and blocks program switch', async () => {
    const activeRaw = JSON.parse(JSON.stringify(legacy)); const session = activeRaw.sessions.at(-1); session.status = 'active'; session.endedAt = null; session.pausedAt = session.startedAt; session.pausedMs = 0;
    await old.evaluate(raw => readImport(new File([JSON.stringify({ app: 'FORGE', version: 1, data: raw })], 'synthetic-active-v1.json')), activeRaw);
    await old.locator('#import-mode').selectOption('replace'); await submit(old); await submit(old);
    await reload(old);
    assert.deepEqual(await old.evaluate(() => active()), session);
    assert.equal(await old.evaluate(() => applyProgram('athletic-cutting-v2')), false);
  });
  await check('Atomic failure rolls back entire migration transaction and preserves disk', async () => {
    await page.evaluate(async () => {
      const before = await readAll(); const candidate = clone(data); candidate.exercises.push({ ...candidate.exercises[0], id: 'qa-abort' });
      candidate.settings[0].unit = 'lb';
      const original = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function(record) { const request = original.call(this, record); if (record.id === 'qa-abort') this.transaction.abort(); return request; };
      let saved; try { saved = await persist(candidate); } finally { IDBObjectStore.prototype.put = original; }
      if (saved || JSON.stringify(await readAll()) !== JSON.stringify(before)) throw new Error('transaction not rolled back');
    });
    await reload(page);
  });
  await check('Concurrent stale tab cannot overwrite newer records, even without BroadcastChannel', async () => {
    const tab = await context.newPage(); await tab.goto(base + '/app/'); await ready(tab);
    await tab.evaluate(() => { channel?.close(); channel = null; });
    await page.evaluate(async () => { prefs().defaultRest = 120; await persist(); });
    const result = await tab.evaluate(async () => { prefs().defaultRest = 35; const saved = await persist(); return { saved, rest: (await readAll()).settings[0].defaultRest }; });
    assert.equal(result.saved, false); assert.equal(result.rest, 120); await tab.close();
  });
  const scratchContext = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  const scratch = await scratchContext.newPage(); scratch.on('pageerror', e => errors.push(e.message));
  await scratch.goto(base + '/app/'); await ready(scratch);
  await check('Plan editor saves groups, rest, sets and order without changing active snapshots', async () => {
    await scratch.evaluate(() => startSession('plan-v2-0'));
    const snapshot = await scratch.evaluate(() => clone(active().exercises));
    await scratch.evaluate(() => editPlan('plan-v2-0'));
    await scratch.locator('#plan-name').fill('Plano V2 QA editado');
    await scratch.locator('[data-plan-item="plan-v2-0-item-1"][data-field="sets"]').fill('2');
    await scratch.locator('[data-plan-item="plan-v2-0-item-5"][data-field="superset"]').fill('C');
    await scratch.locator('[data-plan-item="plan-v2-0-item-5"][data-field="supersetRest"]').fill('90');
    await scratch.locator('[data-action="plan-down"][data-id="plan-v2-0-item-0"]').click();
    await submit(scratch);
    assert.deepEqual(await scratch.evaluate(() => active().exercises), snapshot);
    await reload(scratch);
    const item = await scratch.evaluate(() => getPlan(0).items.find(x => x.id === 'plan-v2-0-item-5'));
    assert.equal(item.superset, 'C'); assert.equal(item.supersetRest, 90);
    assert.equal(await scratch.evaluate(() => getPlan(0).items[0].sets), 2);
  });
  await check('Running interval catches up after reload, auto-records once and fits mobile screens', async () => {
    await scratch.locator('[data-action="finish"]').click(); await submit(scratch);
    await scratch.locator('[data-action="close-modal"]').last().click();
    await scratch.evaluate(() => startSession('plan-v2-2'));
    await scratch.evaluate(async () => {
      const s = active(), e = s.exercises.find(e => e.intervalKind);
      s.exercises.filter(e => e.stage === 'Musculação').forEach(e => e.skipped = true);
      e.intervalConfig = { ...intervalPreset('speed'), cycles: 1, runSec: 1, walkSec: 1, warmupSec: 1, cooldownSec: 1 };
      await intervalAction('interval-start', e.id);
      e.intervalTimer.cursorAt -= 600000;
      await persist();
    });
    await reload(scratch); await scratch.evaluate(() => saveChain);
    const timer = await scratch.evaluate(() => active().exercises.find(e => e.intervalTimer));
    assert.equal(timer.intervalTimer.status, 'completed'); assert.equal(timer.sets[0].durationSec, 4); assert.equal(timer.intervalTimer.log.length, 4);
    await reload(scratch);
    assert.deepEqual(await scratch.evaluate(() => active().exercises.find(e => e.intervalTimer)), timer);
    for (const width of [320, 390]) {
      await scratch.setViewportSize({ width, height: 844 });
      await scratch.locator('[data-interval-panel]').scrollIntoViewIfNeeded();
      assert.equal(await scratch.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      const nav = await scratch.locator('#nav').boundingBox(); assert.ok(nav.y >= 0 && nav.y + nav.height <= 844);
    }
    await scratch.screenshot({ path: '/tmp/forge-v2-interval.png' });
  });
  await check('Explicit V1 reset remains available and preserves edited V2 plans and sessions', async () => {
    await scratch.locator('[data-action="finish"]').click(); await submit(scratch);
    await scratch.locator('[data-action="close-modal"]').last().click();
    const before = await scratch.evaluate(() => ({ sessions: clone(data.sessions), plans: data.plans.filter(p => p.programId === V2_ID) }));
    assert.equal(await scratch.evaluate(() => restoreLegacyDefaults()), true);
    const after = await scratch.evaluate(() => ({ sessions: clone(data.sessions), plans: data.plans.filter(p => p.programId === V2_ID) }));
    assert.deepEqual(after, before);
  });
  await check('Update rechecks active workouts after asynchronous pending saves', async () => {
    await scratch.evaluate(async () => {
      const chain = saveChain, worker = waitingWorker;
      let release, sent = false;
      waitingWorker = { postMessage() { sent = true; } };
      saveChain = new Promise(resolve => release = resolve);
      const updating = applyAppUpdate();
      const record = clone(data.sessions[0]); record.id = 'qa-race'; record.status = 'active'; record.startedAt = Date.now(); record.endedAt = null; record.pausedAt = null; record.pausedMs = 0;
      data.sessions.push(record);
      release(true);
      const applied = await updating;
      data.sessions = data.sessions.filter(s => s.id !== 'qa-race'); saveChain = chain; waitingWorker = worker;
      if (applied || sent) throw new Error('update applied during a new workout');
    });
  });
  await check('Partially populated invalid database is preserved, never treated as a fresh install', async () => {
    const before = await scratch.evaluate(async () => {
      await saveChain;
      await new Promise((resolve, reject) => { const tx = db.transaction('settings', 'readwrite'); tx.objectStore('settings').delete('preferences'); tx.oncomplete = resolve; tx.onabort = reject; });
      return readAll();
    });
    await scratch.reload(); await scratch.locator('#storage-error:not(.hidden)').waitFor();
    equalData(await scratch.evaluate(() => readAll()), before);
    assert.equal(await scratch.evaluate(() => !!recoveryData && storageFailed), true);
  });
  await check('No browser runtime errors', async () => assert.deepEqual(errors, []));
  console.log(`\n${passed} groups passed. Chromium ${browser.version()}. Synthetic data only.`);
}
run().catch(e => { console.error(e); process.exitCode = 1; }).finally(async () => {
  if (browser) await browser.close(); if (server) { server.closeAllConnections(); server.close(); }
});

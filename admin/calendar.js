/* ---------- Team calendar: Joyal & Aayushi ---------- */
const CAL_PEOPLE = { joyal: 'Joyal', aayushi: 'Aayushi' };
const CAL_SERIES = {
  'Tuesday Talks': 'Supply Chain & Logistics',
  'Mentorship Thursday': 'Careers & Mentorship',
  'Support Friday': 'Leadership & Growth',
  'Opportunity Saturday': 'Opportunities & Events'
};
const CAL_STATUS = { not_started: 'Not started', drafted: 'Drafted', posted: 'Posted' };
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const WEEKDAYS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];

const cal = { year: 0, month: 0, items: [], plan: null, sel: null, editingPostId: null, ready: false };

const pad = n => String(n).padStart(2, '0');
const ymd = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;          // m is 0-based
function todayStr() { const d = new Date(); return ymd(d.getFullYear(), d.getMonth(), d.getDate()); }
function gridRange() {
  const first = new Date(Date.UTC(cal.year, cal.month, 1));
  const lead = (first.getUTCDay() + 6) % 7;                         // Monday-first grid
  const start = new Date(Date.UTC(cal.year, cal.month, 1 - lead));
  const days = Math.ceil((lead + new Date(Date.UTC(cal.year, cal.month + 1, 0)).getUTCDate()) / 7) * 7;
  const out = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(start); d.setUTCDate(start.getUTCDate() + i);
    out.push({ str: d.toISOString().slice(0, 10), day: d.getUTCDate(), inMonth: d.getUTCMonth() === cal.month });
  }
  return out;
}
function prettyDate(str) {
  const d = new Date(str + 'T00:00:00Z');
  return d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}
function itemsFor(date, who, type) {
  return cal.items.filter(i => i.date === date && i.assignee === who && (!type || i.type === type));
}

function initCalendarPanel() {
  if (cal.ready) return;
  cal.ready = true;
  const now = new Date();
  cal.year = now.getFullYear(); cal.month = now.getMonth();

  $('#calendarPanel').innerHTML = `
    <div class="cal-head">
      <h2>Team Calendar</h2>
      <div class="cal-nav">
        <button class="small secondary" id="calPrev" aria-label="Previous month">‹</button>
        <b id="calTitle"></b>
        <button class="small secondary" id="calNext" aria-label="Next month">›</button>
        <button class="small secondary" id="calToday">Today</button>
        <button class="small" id="calImportBtn">Import 4-week content plan</button>
      </div>
    </div>
    <p class="muted cal-hint">Click <b>Joyal</b> or <b>Aayushi</b> on any date to open their to-do list and community post drafts.</p>
    <div id="calImportBox" class="cal-import" hidden></div>
    <div class="cal-scroll"><div id="calGrid" class="cal-grid"></div></div>
  `;

  $('#calPrev').onclick = () => shiftMonth(-1);
  $('#calNext').onclick = () => shiftMonth(1);
  $('#calToday').onclick = () => { const n = new Date(); cal.year = n.getFullYear(); cal.month = n.getMonth(); loadCalendar(); };
  $('#calImportBtn').onclick = toggleImportBox;
  $('#calGrid').addEventListener('click', e => {
    const chip = e.target.closest('.cal-chip');
    if (chip) openCalModal(chip.dataset.date, chip.dataset.who);
  });

  // Modal shell (built once)
  const modal = document.createElement('div');
  modal.id = 'calModal'; modal.className = 'cal-modal'; modal.hidden = true;
  modal.innerHTML = `
    <div class="cal-modal__card" role="dialog" aria-modal="true" aria-labelledby="calModalTitle">
      <div class="cal-modal__top">
        <div><h3 id="calModalTitle"></h3><p class="muted" id="calModalDate"></p></div>
        <button class="small secondary" id="calModalClose" aria-label="Close">✕</button>
      </div>

      <h4>To-do list</h4>
      <form id="calTaskForm" class="cal-inline-form">
        <input type="text" id="calTaskInput" maxlength="300" placeholder="Add a task…" required>
        <button type="submit">Add</button>
      </form>
      <ul id="calTaskList" class="cal-tasks"></ul>

      <h4>Community posts <span class="muted">(text to copy &amp; paste into the community)</span></h4>
      <div id="calPostList" class="cal-posts"></div>

      <form id="calPostForm" class="cal-post-form">
        <div class="cal-post-form__title"><b id="calPostFormTitle">New community post</b>
          <select id="calTemplate" title="Start from the content plan"><option value="">Start from content plan…</option></select>
        </div>
        <div class="cal-two">
          <label>Series
            <select id="calSeries"><option value="">— none —</option>${Object.keys(CAL_SERIES).map(s => `<option>${esc(s)}</option>`).join('')}</select>
          </label>
          <label>Status
            <select id="calStatus">${Object.entries(CAL_STATUS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
          </label>
        </div>
        <label>Theme / topic <input type="text" id="calTheme" maxlength="200" placeholder="e.g. Career journeys"></label>
        <label>Post text <textarea id="calPostText" rows="6" maxlength="5000" placeholder="Type the discussion prompt / post content here…" required></textarea></label>
        <details>
          <summary>More details (pillar, format, host action)</summary>
          <div class="cal-more">
            <label>Pillar <input type="text" id="calPillar" maxlength="100"></label>
            <label>Suggested format <input type="text" id="calFormat" maxlength="150" placeholder="e.g. Reflection question"></label>
            <label>Admin / host action <textarea id="calHost" rows="2" maxlength="1000"></textarea></label>
            <label>Suggested member contribution <textarea id="calMember" rows="2" maxlength="1000"></textarea></label>
          </div>
        </details>
        <div class="actions">
          <button type="submit" id="calPostSave">Save post</button>
          <button type="button" class="secondary" id="calPostCancel" hidden>Cancel edit</button>
        </div>
        <p id="calPostMsg" class="muted"></p>
      </form>
    </div>`;
  document.body.appendChild(modal);

  $('#calModalClose').onclick = closeCalModal;
  modal.addEventListener('mousedown', e => { if (e.target === modal) closeCalModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) closeCalModal(); });

  $('#calTaskForm').addEventListener('submit', addTask);
  $('#calTaskList').addEventListener('change', e => {
    const cb = e.target.closest('input[type=checkbox]');
    if (cb) calPatch(cb.dataset.id, { done: cb.checked });
  });
  $('#calTaskList').addEventListener('click', e => {
    const del = e.target.closest('[data-del]');
    if (del) calDelete(del.dataset.del, 'Delete this task?');
  });

  $('#calPostForm').addEventListener('submit', savePost);
  $('#calPostCancel').onclick = resetPostForm;
  $('#calSeries').addEventListener('change', e => {
    const p = CAL_SERIES[e.target.value];
    if (p && !$('#calPillar').value.trim()) $('#calPillar').value = p;
  });
  $('#calTemplate').addEventListener('change', e => applyTemplate(e.target.value));
  $('#calPostList').addEventListener('click', onPostListClick);
  $('#calPostList').addEventListener('change', e => {
    const sel = e.target.closest('select[data-status]');
    if (sel) calPatch(sel.dataset.status, { status: sel.value });
  });

  loadCalendar();
}

function shiftMonth(n) {
  const d = new Date(cal.year, cal.month + n, 1);
  cal.year = d.getFullYear(); cal.month = d.getMonth();
  loadCalendar();
}

async function loadCalendar() {
  const days = gridRange();
  $('#calTitle').textContent = `${MONTHS[cal.month]} ${cal.year}`;
  try {
    const { items } = await api(`/api/admin/calendar?from=${days[0].str}&to=${days[days.length - 1].str}`);
    cal.items = items;
  } catch (err) {
    cal.items = [];
    $('#calGrid').innerHTML = `<p class="error">${esc(err.message)}</p>`;
    return;
  }
  renderCalendar();
  if (cal.sel && !$('#calModal').hidden) renderModalLists();
}

function renderCalendar() {
  const today = todayStr();
  const days = gridRange();
  $('#calGrid').innerHTML =
    WEEKDAYS.map(d => `<div class="cal-dow">${d}</div>`).join('') +
    days.map(d => `
      <div class="cal-cell ${d.inMonth ? '' : 'other'} ${d.str === today ? 'today' : ''}">
        <div class="cal-day">${d.day}</div>
        ${Object.keys(CAL_PEOPLE).map(who => {
          const tasks = itemsFor(d.str, who, 'task');
          const posts = itemsFor(d.str, who, 'post');
          const done = tasks.filter(t => t.done).length;
          const meta = [tasks.length ? `${done}/${tasks.length}` : '', posts.length ? `✎${posts.length}` : ''].filter(Boolean).join(' · ');
          return `<button class="cal-chip ${who} ${tasks.length || posts.length ? 'has' : ''}" data-date="${d.str}" data-who="${who}">
            <span>${CAL_PEOPLE[who]}</span>${meta ? `<small>${meta}</small>` : ''}</button>`;
        }).join('')}
      </div>`).join('');
}

/* ----- modal ----- */
async function openCalModal(date, who) {
  cal.sel = { date, who };
  $('#calModalTitle').textContent = `${CAL_PEOPLE[who]}'s day`;
  $('#calModalDate').textContent = prettyDate(date);
  $('#calModal').hidden = false;
  document.body.style.overflow = 'hidden';
  resetPostForm();
  renderModalLists();
  if (!cal.plan) {
    try { cal.plan = (await api('/api/admin/calendar/plan')).plan; } catch { cal.plan = []; }
    $('#calTemplate').innerHTML = '<option value="">Start from content plan…</option>' +
      cal.plan.map((p, i) => `<option value="${i}">Wk ${p.week} ${esc(p.day.slice(0, 3))} — ${esc(p.theme)}</option>`).join('');
  }
  $('#calTaskInput').focus();
}
function closeCalModal() {
  $('#calModal').hidden = true; cal.sel = null;
  document.body.style.overflow = '';
}

function renderModalLists() {
  const { date, who } = cal.sel;
  const tasks = itemsFor(date, who, 'task');
  $('#calTaskList').innerHTML = tasks.length
    ? tasks.map(t => `<li class="${t.done ? 'done' : ''}">
        <label class="checkbox-row"><input type="checkbox" data-id="${t._id}" ${t.done ? 'checked' : ''}><span>${esc(t.text)}</span></label>
        <button class="small danger" data-del="${t._id}" aria-label="Delete task">✕</button></li>`).join('')
    : '<li class="muted empty">No tasks for this day yet.</li>';

  const posts = itemsFor(date, who, 'post');
  $('#calPostList').innerHTML = posts.length
    ? posts.map(p => `
      <div class="cal-post">
        <div class="cal-post__meta">
          ${p.series ? `<span class="badge">${esc(p.series)}</span>` : ''}
          ${p.theme ? `<b>${esc(p.theme)}</b>` : ''}
          <select data-status="${p._id}" class="cal-status ${p.status}">
            ${Object.entries(CAL_STATUS).map(([k, v]) => `<option value="${k}" ${p.status === k ? 'selected' : ''}>${v}</option>`).join('')}
          </select>
        </div>
        <div class="cal-post__text">${esc(p.text)}</div>
        ${(p.format || p.hostAction || p.memberContribution) ? `<details class="cal-post__more"><summary>Details</summary>
          ${p.pillar ? `<p><b>Pillar:</b> ${esc(p.pillar)}</p>` : ''}
          ${p.format ? `<p><b>Format:</b> ${esc(p.format)}</p>` : ''}
          ${p.hostAction ? `<p><b>Host action:</b> ${esc(p.hostAction)}</p>` : ''}
          ${p.memberContribution ? `<p><b>Member contribution:</b> ${esc(p.memberContribution)}</p>` : ''}</details>` : ''}
        <div class="actions">
          <button class="small" data-copy="${p._id}">Copy text</button>
          <button class="small secondary" data-edit="${p._id}">Edit</button>
          <button class="small danger" data-delpost="${p._id}">Delete</button>
        </div>
        <p class="muted cal-post__by">Saved by ${esc(p.updatedBy || p.createdBy || 'admin')}</p>
      </div>`).join('')
    : '<p class="muted empty">No posts drafted for this day yet.</p>';
}

async function addTask(e) {
  e.preventDefault();
  const input = $('#calTaskInput');
  const text = input.value.trim();
  if (!text) return;
  try {
    await api('/api/admin/calendar', { method: 'POST', body: JSON.stringify({ type: 'task', date: cal.sel.date, assignee: cal.sel.who, text }) });
    input.value = '';
    await loadCalendar();
  } catch (err) { alert(err.message); }
}

async function calPatch(id, body) {
  try {
    await api(`/api/admin/calendar/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
    await loadCalendar();
  } catch (err) { alert(err.message); await loadCalendar(); }
}
async function calDelete(id, msg) {
  if (!confirm(msg)) return;
  try {
    await api(`/api/admin/calendar/${id}`, { method: 'DELETE' });
    if (cal.editingPostId === id) resetPostForm();
    await loadCalendar();
  } catch (err) { alert(err.message); }
}

/* ----- post form ----- */
function postFormValues() {
  return {
    text: $('#calPostText').value.trim(), series: $('#calSeries').value, theme: $('#calTheme').value.trim(),
    status: $('#calStatus').value, pillar: $('#calPillar').value.trim(), format: $('#calFormat').value.trim(),
    hostAction: $('#calHost').value.trim(), memberContribution: $('#calMember').value.trim()
  };
}
function fillPostForm(v) {
  $('#calPostText').value = v.text || ''; $('#calSeries').value = v.series || ''; $('#calTheme').value = v.theme || '';
  $('#calStatus').value = v.status || 'not_started'; $('#calPillar').value = v.pillar || ''; $('#calFormat').value = v.format || '';
  $('#calHost').value = v.hostAction || ''; $('#calMember').value = v.memberContribution || '';
}
function resetPostForm() {
  cal.editingPostId = null;
  fillPostForm({});
  $('#calTemplate').value = '';
  $('#calPostFormTitle').textContent = 'New community post';
  $('#calPostSave').textContent = 'Save post';
  $('#calPostCancel').hidden = true;
  $('#calPostMsg').textContent = '';
}
function applyTemplate(i) {
  if (i === '' || !cal.plan[i]) return;
  const p = cal.plan[i];
  fillPostForm({ text: p.text, series: p.series, theme: p.theme, pillar: p.pillar, format: p.format, hostAction: p.hostAction, memberContribution: p.memberContribution, status: 'not_started' });
}
async function savePost(e) {
  e.preventDefault();
  const v = postFormValues();
  if (!v.text) { $('#calPostMsg').textContent = 'Please type the post text.'; return; }
  const btn = $('#calPostSave'); btn.disabled = true;
  try {
    if (cal.editingPostId) {
      await api(`/api/admin/calendar/${cal.editingPostId}`, { method: 'PATCH', body: JSON.stringify(v) });
    } else {
      await api('/api/admin/calendar', { method: 'POST', body: JSON.stringify({ ...v, type: 'post', date: cal.sel.date, assignee: cal.sel.who }) });
    }
    resetPostForm();
    $('#calPostMsg').textContent = 'Saved.';
    await loadCalendar();
  } catch (err) { $('#calPostMsg').textContent = err.message; }
  finally { btn.disabled = false; }
}

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch {}
    ta.remove();
    return ok;
  }
}
async function onPostListClick(e) {
  const copyBtn = e.target.closest('[data-copy]');
  const editBtn = e.target.closest('[data-edit]');
  const delBtn = e.target.closest('[data-delpost]');
  if (copyBtn) {
    const post = cal.items.find(i => i._id === copyBtn.dataset.copy);
    if (!post) return;
    const ok = await copyText(post.text);
    const old = copyBtn.textContent;
    copyBtn.textContent = ok ? 'Copied ✓' : 'Copy failed';
    setTimeout(() => { copyBtn.textContent = old; }, 1500);
  } else if (editBtn) {
    const post = cal.items.find(i => i._id === editBtn.dataset.edit);
    if (!post) return;
    cal.editingPostId = post._id;
    fillPostForm(post);
    $('#calPostFormTitle').textContent = 'Editing post';
    $('#calPostSave').textContent = 'Update post';
    $('#calPostCancel').hidden = false;
    $('#calPostText').focus();
    $('#calPostForm').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } else if (delBtn) {
    calDelete(delBtn.dataset.delpost, 'Delete this post draft?');
  }
}

/* ----- import the 4-week plan ----- */
function toggleImportBox() {
  const box = $('#calImportBox');
  if (!box.hidden) { box.hidden = true; return; }
  const first = `${cal.year}-${pad(cal.month + 1)}-01`;
  box.innerHTML = `
    <b>Import the 4-week content plan</b>
    <p class="muted">Adds the 16 posts (Tue / Thu / Fri / Sat × 4 weeks) from the content calendar as drafts. Existing ones are skipped, so it's safe to run twice.</p>
    <div class="cal-import__row">
      <label>Start week (any date, snaps to Monday) <input type="date" id="calImpDate" value="${first}"></label>
      <label>Assign to
        <select id="calImpWho"><option value="alternate">Alternate Joyal / Aayushi</option><option value="joyal">Joyal</option><option value="aayushi">Aayushi</option></select>
      </label>
      <button id="calImpGo">Import</button>
    </div>
    <p id="calImpMsg" class="muted"></p>`;
  box.hidden = false;
  $('#calImpGo').onclick = async () => {
    const startDate = $('#calImpDate').value;
    if (!startDate) { $('#calImpMsg').textContent = 'Pick a start date.'; return; }
    $('#calImpGo').disabled = true;
    try {
      const r = await api('/api/admin/calendar/import-plan', { method: 'POST', body: JSON.stringify({ startDate, assignee: $('#calImpWho').value }) });
      $('#calImpMsg').textContent = r.message;
      const d = new Date(r.firstDate + 'T00:00:00Z');
      cal.year = d.getUTCFullYear(); cal.month = d.getUTCMonth();
      await loadCalendar();
    } catch (err) { $('#calImpMsg').textContent = err.message; }
    finally { $('#calImpGo').disabled = false; }
  };
}

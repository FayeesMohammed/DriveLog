export const DATETIME_PICKER_STYLES = `
  .df-dtp-wrap { position: relative; width: 100%; }
  .df-dtp-native-hidden {
    position: absolute !important; opacity: 0 !important; pointer-events: none !important;
    width: 1px !important; height: 1px !important; margin: 0 !important; padding: 0 !important;
  }
  .df-dtp-trigger {
    width: 100%; height: 36px; padding: 0 11px;
    border: 1px solid var(--border); border-radius: var(--radius-sm);
    background: #FFFFFF; color: #172033;
    font-family: inherit; font-size: 0.84rem; font-weight: 500;
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    cursor: pointer; text-align: left;
    transition: border-color 150ms ease, box-shadow 150ms ease, background 150ms ease;
  }
  .df-dtp-trigger:hover { border-color: #93C5FD; background: #F8FAFC; }
  .df-dtp-trigger:focus-visible, .df-dtp-trigger.open {
    border-color: #2563EB; box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.14); outline: none;
  }
  .df-dtp-trigger.placeholder { color: #64748B; font-weight: 400; }
  .df-dtp-icon { color: #2563EB; display: inline-flex; align-items: center; flex-shrink: 0; }

  .df-dtp-popover {
    position: fixed; z-index: 200;
    background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 14px;
    box-shadow: 0 20px 44px -10px rgba(15, 23, 42, 0.22), 0 4px 12px rgba(15, 23, 42, 0.06);
    display: none; flex-direction: column; overflow: hidden;
    max-width: calc(100vw - 16px); max-height: calc(100vh - 16px);
    transform-origin: top left;
  }
  .df-dtp-popover.open { display: flex; animation: dfDtpIn 160ms cubic-bezier(0.16, 1, 0.3, 1); }
  @keyframes dfDtpIn {
    from { opacity: 0; transform: scale(0.97) translateY(-4px); }
    to { opacity: 1; transform: scale(1) translateY(0); }
  }

  .df-dtp-body { display: flex; flex-direction: row; }
  .df-dtp-cal { width: 292px; padding: 14px; display: flex; flex-direction: column; gap: 10px; }
  .df-dtp-cal-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .df-dtp-ym { display: flex; align-items: center; gap: 6px; }
  .df-dtp-select {
    height: 30px; padding: 0 8px; border: 1px solid #E2E8F0; border-radius: 7px;
    background: #F8FAFC; color: #172033; font-family: inherit; font-size: 0.82rem; font-weight: 600;
    cursor: pointer; transition: border-color 150ms ease;
  }
  .df-dtp-select:hover, .df-dtp-select:focus { border-color: #2563EB; outline: none; }
  .df-dtp-nav { display: flex; align-items: center; gap: 4px; }
  .df-dtp-nav-btn {
    width: 30px; height: 30px; border-radius: 999px; border: 1px solid #E2E8F0;
    background: #FFFFFF; color: #334155; cursor: pointer;
    display: inline-flex; align-items: center; justify-content: center; font-size: 0.9rem;
    transition: all 150ms ease;
  }
  .df-dtp-nav-btn:hover { background: #EFF6FF; border-color: #93C5FD; color: #2563EB; }

  .df-dtp-weekdays {
    display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; text-align: center;
    font-size: 0.72rem; font-weight: 600; color: #64748B; padding: 2px 0;
  }
  .df-dtp-grid {
    display: grid; grid-template-columns: repeat(7, 1fr); gap: 3px;
    animation: dfDtpFade 140ms ease;
  }
  @keyframes dfDtpFade { from { opacity: 0.45; } to { opacity: 1; } }

  .df-dtp-day {
    height: 36px; border-radius: 8px; border: 1px solid transparent;
    background: transparent; color: #172033; font-family: inherit;
    font-size: 0.82rem; font-weight: 500; font-variant-numeric: tabular-nums;
    cursor: pointer; display: inline-flex; align-items: center; justify-content: center;
    position: relative; transition: background 140ms ease, color 140ms ease, border-color 140ms ease, transform 100ms ease;
  }
  .df-dtp-day:hover:not(:disabled):not(.selected) { background: #EFF6FF; color: #1D4ED8; }
  .df-dtp-day:active:not(:disabled) { transform: scale(0.95); }
  .df-dtp-day.outside { color: #94A3B8; font-weight: 400; }
  .df-dtp-day.today:not(.selected) { border-color: #93C5FD; color: #2563EB; font-weight: 700; }
  .df-dtp-day.selected { background: #2563EB; color: #FFFFFF; font-weight: 600; box-shadow: 0 2px 8px rgba(37, 99, 235, 0.3); }
  .df-dtp-day:disabled { color: #CBD5E1; background: #F8FAFC; cursor: not-allowed; text-decoration: line-through; }

  .df-dtp-time {
    width: 214px; border-left: 1px solid #E2E8F0; padding: 14px 12px;
    display: flex; flex-direction: column; gap: 10px; background: #F8FAFC;
  }
  .df-dtp-time-head {
    font-size: 0.74rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em;
    color: #64748B; display: flex; align-items: center; justify-content: space-between;
  }
  .df-dtp-ampm {
    display: grid; grid-template-columns: 1fr 1fr; gap: 3px;
    background: #E2E8F0; padding: 3px; border-radius: 8px;
  }
  .df-dtp-ampm-btn {
    border: none; border-radius: 6px; padding: 5px 8px; font-family: inherit;
    font-size: 0.76rem; font-weight: 700; color: #475569; background: transparent;
    cursor: pointer; transition: all 150ms ease;
  }
  .df-dtp-ampm-btn.active { background: #2563EB; color: #FFFFFF; box-shadow: 0 1px 4px rgba(37, 99, 235, 0.25); }

  .df-dtp-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; flex: 1; min-height: 0; }
  .df-dtp-col {
    max-height: 204px; overflow-y: auto; scroll-behavior: smooth;
    display: flex; flex-direction: column; gap: 3px; padding-right: 2px;
    scrollbar-width: thin;
  }
  .df-dtp-col-title { font-size: 0.68rem; font-weight: 600; color: #64748B; text-align: center; margin-bottom: 2px; }
  .df-dtp-slot {
    height: 32px; flex-shrink: 0; border-radius: 7px; border: none;
    background: #FFFFFF; color: #172033; font-family: inherit;
    font-size: 0.82rem; font-weight: 500; font-variant-numeric: tabular-nums;
    cursor: pointer; transition: background 140ms ease, color 140ms ease;
  }
  .df-dtp-slot:hover:not(.selected) { background: #EFF6FF; color: #1D4ED8; }
  .df-dtp-slot.selected { background: #2563EB; color: #FFFFFF; font-weight: 600; }

  .df-dtp-foot {
    border-top: 1px solid #E2E8F0; padding: 10px 14px; background: #FFFFFF;
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
  }
  .df-dtp-foot-btn {
    height: 30px; padding: 0 10px; border-radius: 7px; border: 1px solid #E2E8F0;
    background: #FFFFFF; color: #334155; font-family: inherit; font-size: 0.78rem; font-weight: 600;
    cursor: pointer; transition: all 140ms ease;
  }
  .df-dtp-foot-btn:hover { background: #F1F5F9; border-color: #CBD5E1; }
  .df-dtp-foot-btn.primary { background: #2563EB; border-color: #2563EB; color: #FFFFFF; }
  .df-dtp-foot-btn.primary:hover { background: #1D4ED8; }

  @media (max-width: 560px) {
    .df-dtp-body { flex-direction: column; }
    .df-dtp-cal { width: 100%; min-width: 280px; }
    .df-dtp-time { width: 100%; border-left: none; border-top: 1px solid #E2E8F0; }
    .df-dtp-col { max-height: 132px; }
  }
`;
export const DATETIME_PICKER_SCRIPT = `
  const DTP_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DTP_WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  let dtpActiveInput = null;
  let dtpState = { mode: 'datetime', viewYear: 2026, viewMonth: 11, selDate: '', hour12: 9, minute: 0, ampm: 'AM' };

  function ensureDtpPopover() {
    let pop = document.getElementById('df-dtp-popover');
    if (pop) return pop;
    pop = document.createElement('div');
    pop.id = 'df-dtp-popover';
    pop.className = 'df-dtp-popover';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', 'Date and time picker');
    document.body.appendChild(pop);
    document.addEventListener('mousedown', (ev) => {
      if (!pop.classList.contains('open')) return;
      const target = ev.target;
      if (pop.contains(target)) return;
      if (target && target.closest && target.closest('.df-dtp-trigger')) return;
      closeDtpPopover();
    });
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && pop.classList.contains('open')) closeDtpPopover();
    });
    return pop;
  }

  function pad2(n) { return String(n).padStart(2, '0'); }

  function parseDtpValue(val, mode) {
    const nowIst = new Date(Date.now() + 330 * 60 * 1000);
    const defDate = nowIst.toISOString().slice(0, 10);
    if (!val) {
      return { date: '', viewYear: Number(defDate.slice(0, 4)), viewMonth: Number(defDate.slice(5, 7)) - 1, hour12: 9, minute: 0, ampm: 'AM' };
    }
    const [dPart, tPart] = String(val).split('T');
    const [y, m, d] = (dPart || defDate).split('-').map(Number);
    let hour12 = 9, minute = 0, ampm = 'AM';
    if (mode === 'datetime' && tPart) {
      const [hh, mm] = tPart.split(':').map(Number);
      if (Number.isFinite(hh)) {
        ampm = hh >= 12 ? 'PM' : 'AM';
        hour12 = hh % 12 || 12;
      }
      if (Number.isFinite(mm)) minute = mm;
    }
    return {
      date: y && m && d ? (y + '-' + pad2(m) + '-' + pad2(d)) : '',
      viewYear: y || 2026,
      viewMonth: (m ? m - 1 : 0),
      hour12,
      minute,
      ampm,
    };
  }

  function formatDtpDisplay(val, mode) {
    if (!val) return mode === 'datetime' ? 'Select date & time' : 'Select date';
    const [dPart, tPart] = String(val).split('T');
    const [y, m, d] = (dPart || '').split('-').map(Number);
    if (!y || !m || !d) return val;
    const dStr = pad2(d) + ' ' + DTP_MONTHS[m - 1].slice(0, 3) + ' ' + y;
    if (mode !== 'datetime' || !tPart) return dStr;
    const [hh, mm] = tPart.split(':').map(Number);
    const ampm = hh >= 12 ? 'PM' : 'AM';
    const h12 = hh % 12 || 12;
    return dStr + ', ' + pad2(h12) + ':' + pad2(mm || 0) + ' ' + ampm;
  }

  function commitDtpValue() {
    if (!dtpActiveInput) return;
    const prev = dtpActiveInput.value;
    if (!dtpState.selDate) {
      dtpActiveInput.value = '';
    } else if (dtpState.mode === 'datetime') {
      let h24 = dtpState.hour12 % 12;
      if (dtpState.ampm === 'PM') h24 += 12;
      dtpActiveInput.value = dtpState.selDate + 'T' + pad2(h24) + ':' + pad2(dtpState.minute);
    } else {
      dtpActiveInput.value = dtpState.selDate;
    }
    syncDtpTriggerText(dtpActiveInput);
    if (dtpActiveInput.value !== prev) {
      dtpActiveInput.dispatchEvent(new Event('input', { bubbles: true }));
      dtpActiveInput.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  function syncDtpTriggerText(inp) {
    if (!inp) return;
    const trig = inp.parentElement && inp.parentElement.querySelector('.df-dtp-trigger');
    if (!trig) return;
    const mode = inp.type === 'datetime-local' ? 'datetime' : 'date';
    const lbl = trig.querySelector('.df-dtp-label');
    if (lbl) lbl.textContent = formatDtpDisplay(inp.value, mode);
    trig.classList.toggle('placeholder', !inp.value);
  }

  function closeDtpPopover() {
    const pop = document.getElementById('df-dtp-popover');
    if (pop) pop.classList.remove('open');
    document.querySelectorAll('.df-dtp-trigger.open').forEach((el) => el.classList.remove('open'));
    dtpActiveInput = null;
  }

  function positionDtpPopover(trig, pop) {
    const rect = trig.getBoundingClientRect();
    const popRect = pop.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = rect.left;
    let top = rect.bottom + 6;
    if (left + popRect.width > vw - 8) left = Math.max(8, vw - popRect.width - 8);
    if (top + popRect.height > vh - 8) top = Math.max(8, rect.top - popRect.height - 6);
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }

  function isDateDisabled(isoDate) {
    if (!dtpActiveInput) return false;
    const min = dtpActiveInput.min ? String(dtpActiveInput.min).slice(0, 10) : '';
    const max = dtpActiveInput.max ? String(dtpActiveInput.max).slice(0, 10) : '';
    if (min && isoDate < min) return true;
    if (max && isoDate > max) return true;
    return false;
  }

  function renderDtpPopover() {
    const pop = ensureDtpPopover();
    const y = dtpState.viewYear;
    const m = dtpState.viewMonth;
    const firstDay = new Date(y, m, 1).getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const daysInPrev = new Date(y, m, 0).getDate();
    const todayIst = new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);

    const cells = [];
    for (let i = firstDay - 1; i >= 0; i--) {
      const d = daysInPrev - i;
      const pm = m === 0 ? 11 : m - 1;
      const py = m === 0 ? y - 1 : y;
      const iso = py + '-' + pad2(pm + 1) + '-' + pad2(d);
      cells.push({ d, iso, outside: true });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = y + '-' + pad2(m + 1) + '-' + pad2(d);
      cells.push({ d, iso, outside: false });
    }
    const rem = 42 - cells.length;
    for (let d = 1; d <= rem; d++) {
      const nm = m === 11 ? 0 : m + 1;
      const ny = m === 11 ? y + 1 : y;
      const iso = ny + '-' + pad2(nm + 1) + '-' + pad2(d);
      cells.push({ d, iso, outside: true });
    }

    const years = [];
    for (let yr = 1990; yr <= 2040; yr++) years.push(yr);

    const hoursHtml = Array.from({ length: 12 }, (_, idx) => {
      const h = idx + 1;
      return '<button type="button" class="df-dtp-slot ' + (dtpState.hour12 === h ? 'selected' : '') + '" onclick="dtpSelectHour(' + h + ')">' + pad2(h) + '</button>';
    }).join('');

    const minsHtml = Array.from({ length: 12 }, (_, idx) => idx * 5).concat(
      dtpState.minute % 5 !== 0 ? [dtpState.minute] : []
    ).sort((a, b) => a - b).map((mn) =>
      '<button type="button" class="df-dtp-slot ' + (dtpState.minute === mn ? 'selected' : '') + '" onclick="dtpSelectMinute(' + mn + ')">' + pad2(mn) + '</button>'
    ).join('');

    pop.innerHTML = '' +
      '<div class="df-dtp-body">' +
        '<div class="df-dtp-cal">' +
          '<div class="df-dtp-cal-head">' +
            '<div class="df-dtp-ym">' +
              '<select class="df-dtp-select" aria-label="Month" onchange="dtpSetMonth(Number(this.value))">' +
                DTP_MONTHS.map((mn, idx) => '<option value="' + idx + '"' + (idx === m ? ' selected' : '') + '>' + mn + '</option>').join('') +
              '</select>' +
              '<select class="df-dtp-select" aria-label="Year" onchange="dtpSetYear(Number(this.value))">' +
                years.map((yr) => '<option value="' + yr + '"' + (yr === y ? ' selected' : '') + '>' + yr + '</option>').join('') +
              '</select>' +
            '</div>' +
            '<div class="df-dtp-nav">' +
              '<button type="button" class="df-dtp-nav-btn" aria-label="Previous month" onclick="dtpStepMonth(-1)">‹</button>' +
              '<button type="button" class="df-dtp-nav-btn" aria-label="Next month" onclick="dtpStepMonth(1)">›</button>' +
            '</div>' +
          '</div>' +
          '<div class="df-dtp-weekdays">' + DTP_WEEKDAYS.map((w) => '<span>' + w + '</span>').join('') + '</div>' +
          '<div class="df-dtp-grid">' +
            cells.map((c) => {
              const isSel = dtpState.selDate === c.iso;
              const isToday = todayIst === c.iso;
              const disabled = isDateDisabled(c.iso);
              return '<button type="button" class="df-dtp-day' + (c.outside ? ' outside' : '') + (isToday ? ' today' : '') + (isSel ? ' selected' : '') + '" ' +
                (disabled ? 'disabled ' : 'onclick="dtpSelectDate(\\'' + c.iso + '\\')" ') + '>' + c.d + '</button>';
            }).join('') +
          '</div>' +
        '</div>' +
        (dtpState.mode === 'datetime' ? '<div class="df-dtp-time">' +
          '<div class="df-dtp-time-head"><span>Time (IST)</span><span>' + pad2(dtpState.hour12) + ':' + pad2(dtpState.minute) + ' ' + dtpState.ampm + '</span></div>' +
          '<div class="df-dtp-ampm" role="group" aria-label="AM or PM">' +
            '<button type="button" class="df-dtp-ampm-btn ' + (dtpState.ampm === 'AM' ? 'active' : '') + '" onclick="dtpSelectAmPm(\\'AM\\')">AM</button>' +
            '<button type="button" class="df-dtp-ampm-btn ' + (dtpState.ampm === 'PM' ? 'active' : '') + '" onclick="dtpSelectAmPm(\\'PM\\')">PM</button>' +
          '</div>' +
          '<div class="df-dtp-cols">' +
            '<div><div class="df-dtp-col-title">Hour</div><div class="df-dtp-col" id="df-dtp-hours">' + hoursHtml + '</div></div>' +
            '<div><div class="df-dtp-col-title">Min</div><div class="df-dtp-col" id="df-dtp-mins">' + minsHtml + '</div></div>' +
          '</div>' +
        '</div>' : '') +
      '</div>' +
      '<div class="df-dtp-foot">' +
        '<div style="display:flex;gap:6px;">' +
          '<button type="button" class="df-dtp-foot-btn" onclick="dtpClear()">Clear</button>' +
          '<button type="button" class="df-dtp-foot-btn" onclick="dtpToday()">Today</button>' +
        '</div>' +
        '<button type="button" class="df-dtp-foot-btn primary" onclick="closeDtpPopover()">Done</button>' +
      '</div>';
  }

  function openDtpForInput(inp, trig) {
    const pop = ensureDtpPopover();
    if (dtpActiveInput === inp && pop.classList.contains('open')) {
      closeDtpPopover();
      return;
    }
    dtpActiveInput = inp;
    const mode = inp.type === 'datetime-local' ? 'datetime' : 'date';
    const parsed = parseDtpValue(inp.value, mode);
    dtpState = { mode, viewYear: parsed.viewYear, viewMonth: parsed.viewMonth, selDate: parsed.date, hour12: parsed.hour12, minute: parsed.minute, ampm: parsed.ampm };
    renderDtpPopover();
    pop.classList.add('open');
    document.querySelectorAll('.df-dtp-trigger.open').forEach((el) => el.classList.remove('open'));
    trig.classList.add('open');
    positionDtpPopover(trig, pop);
    const selH = pop.querySelector('#df-dtp-hours .selected');
    if (selH) selH.scrollIntoView({ block: 'nearest' });
    const selM = pop.querySelector('#df-dtp-mins .selected');
    if (selM) selM.scrollIntoView({ block: 'nearest' });
  }

  function dtpStepMonth(delta) {
    let nm = dtpState.viewMonth + delta;
    let ny = dtpState.viewYear;
    if (nm < 0) { nm = 11; ny -= 1; }
    if (nm > 11) { nm = 0; ny += 1; }
    dtpState.viewMonth = nm;
    dtpState.viewYear = ny;
    renderDtpPopover();
  }
  function dtpSetMonth(m) { dtpState.viewMonth = m; renderDtpPopover(); }
  function dtpSetYear(y) { dtpState.viewYear = y; renderDtpPopover(); }
  function dtpSelectDate(iso) {
    if (isDateDisabled(iso)) return;
    dtpState.selDate = iso;
    dtpState.viewYear = Number(iso.slice(0, 4));
    dtpState.viewMonth = Number(iso.slice(5, 7)) - 1;
    commitDtpValue();
    renderDtpPopover();
    if (dtpState.mode === 'date') closeDtpPopover();
  }
  function dtpSelectHour(h) {
    if (!dtpState.selDate) dtpState.selDate = new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);
    dtpState.hour12 = h;
    commitDtpValue();
    renderDtpPopover();
  }
  function dtpSelectMinute(m) {
    if (!dtpState.selDate) dtpState.selDate = new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);
    dtpState.minute = m;
    commitDtpValue();
    renderDtpPopover();
  }
  function dtpSelectAmPm(ap) {
    if (!dtpState.selDate) dtpState.selDate = new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);
    dtpState.ampm = ap;
    commitDtpValue();
    renderDtpPopover();
  }
  function dtpClear() {
    dtpState.selDate = '';
    commitDtpValue();
    closeDtpPopover();
  }
  function dtpToday() {
    const todayIst = new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);
    if (isDateDisabled(todayIst)) return;
    dtpSelectDate(todayIst);
  }

  function enhanceDateTimePickers(root) {
    const scope = root || document;
    scope.querySelectorAll('input[type="date"], input[type="datetime-local"]').forEach((inp) => {
      if (inp.dataset.dfDtpInit === '1') {
        syncDtpTriggerText(inp);
        return;
      }
      inp.dataset.dfDtpInit = '1';
      const wrap = document.createElement('div');
      wrap.className = 'df-dtp-wrap';
      inp.parentNode.insertBefore(wrap, inp);
      wrap.appendChild(inp);
      inp.classList.add('df-dtp-native-hidden');
      inp.tabIndex = -1;

      const mode = inp.type === 'datetime-local' ? 'datetime' : 'date';
      const trig = document.createElement('button');
      trig.type = 'button';
      trig.className = 'df-dtp-trigger' + (inp.value ? '' : ' placeholder');
      trig.setAttribute('aria-haspopup', 'dialog');
      trig.innerHTML = '<span class="df-dtp-label">' + esc(formatDtpDisplay(inp.value, mode)) + '</span>' +
        '<span class="df-dtp-icon" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg></span>';
      trig.addEventListener('click', () => openDtpForInput(inp, trig));
      wrap.appendChild(trig);
    });
  }
`;
//# sourceMappingURL=datetime-picker.js.map
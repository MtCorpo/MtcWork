(() => {
  if (window.__MTC_WORK_NAV_OVERLAY__) return;
  window.__MTC_WORK_NAV_OVERLAY__ = true;

  const style = document.createElement('style');
  style.textContent = `
    #mtc-nav-fab{position:fixed;right:14px;bottom:88px;z-index:10020;width:48px;height:48px;border:1px solid #7dd3fc66;border-radius:50%;background:linear-gradient(135deg,#3b82f6,#1d4ed8);color:#fff;font-size:20px;box-shadow:0 8px 26px #0008;cursor:pointer}
    #mtc-nav-panel{position:fixed;left:12px;right:12px;bottom:82px;z-index:10019;padding:14px;border:1px solid #38bdf855;border-radius:24px;background:rgba(8,15,28,.92);color:#f8fafc;backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);box-shadow:0 18px 40px #0009;font-family:inherit}
    #mtc-nav-panel[hidden]{display:none}
    #mtc-nav-panel .mtc-nav-handle{width:42px;height:4px;border-radius:9px;background:#ffffff55;margin:0 auto 12px}
    #mtc-nav-panel .mtc-nav-tabs{display:flex;gap:7px;flex-wrap:wrap;margin:10px 0}
    #mtc-nav-panel button{cursor:pointer}
    #mtc-nav-panel .mtc-nav-tab,#mtc-nav-panel .mtc-nav-mode{border:1px solid #ffffff24;background:#ffffff12;color:#e2e8f0;border-radius:999px;padding:7px 12px;font-size:12px}
    #mtc-nav-panel .mtc-nav-tab.active{background:#2563eb;border-color:#93c5fd;color:#fff}
    #mtc-nav-panel .mtc-nav-destination{width:100%;margin-top:5px;padding:10px 12px;border:1px solid #ffffff22;border-radius:12px;background:#0f172a;color:#fff;font-size:14px;outline:none}
    #mtc-nav-panel .mtc-nav-progress{width:100%;margin:12px 0;accent-color:#38bdf8}
    #mtc-nav-panel .mtc-nav-actions{display:flex;gap:9px}
    #mtc-nav-panel .mtc-nav-mode{flex:1;text-align:left;padding:12px}
    #mtc-nav-panel .mtc-nav-start{width:46px;height:46px;border:0;border-radius:50%;background:linear-gradient(135deg,#3b82f6,#1d4ed8);color:white;font-size:18px}
    #mtc-nav-panel .mtc-nav-desc{font-size:12px;color:#cbd5e1;line-height:1.4;min-height:32px}
    #mtc-nav-panel .mtc-nav-heading{font-size:10px;letter-spacing:.14em;color:#94a3b8;font-weight:700}
    @media(min-width:700px){#mtc-nav-panel{left:auto;right:18px;width:390px;bottom:90px}#mtc-nav-fab{right:22px;bottom:24px}}
  `;
  document.head.appendChild(style);

  const panel = document.createElement('section');
  panel.id = 'mtc-nav-panel';
  panel.hidden = true;
  panel.setAttribute('aria-label','MTC Work i Crew — nakładka nawigacji');
  panel.innerHTML = `
    <div class="mtc-nav-handle"></div>
    <div class="mtc-nav-heading">MTCWORK &amp; CREW • NAWIGACJA</div>
    <div class="mtc-nav-tabs" role="tablist">
      <button class="mtc-nav-tab active" data-tab="legendy">Legendy</button>
      <button class="mtc-nav-tab" data-tab="historia">Historia</button>
      <button class="mtc-nav-tab" data-tab="ciekawostki">Ciekawostki</button>
    </div>
    <div style="font-size:12px;color:#94a3b8">Trasa podróży</div>
    <input class="mtc-nav-destination" id="mtc-nav-destination" aria-label="Cel podróży" placeholder="Wpisz adres lub nazwę celu" />
    <p class="mtc-nav-desc" id="mtc-nav-desc">Wybierz cel podróży, aby otworzyć trasę w Google Maps.</p>
    <input class="mtc-nav-progress" type="range" min="0" max="100" value="0" aria-label="Postęp trasy" />
    <div class="mtc-nav-actions">
      <button class="mtc-nav-mode" id="mtc-nav-mode">▣  Transport　⌄</button>
      <button class="mtc-nav-start" id="mtc-nav-start" aria-label="Rozpocznij nawigację">➤</button>
    </div>`;
  document.body.appendChild(panel);

  const fab = document.createElement('button');
  fab.id = 'mtc-nav-fab';
  fab.type = 'button';
  fab.setAttribute('aria-label','Otwórz nakładkę nawigacji');
  fab.textContent = '➤';
  fab.addEventListener('click', () => { panel.hidden = !panel.hidden; });
  document.body.appendChild(fab);

  const descriptions = {
    legendy: 'Wpisz adres lub nazwę celu. Trasę uruchomisz w Google Maps.',
    historia: 'Historia odwiedzonych lokalizacji będzie dostępna po podłączeniu historii tras.',
    ciekawostki: 'Informacje o punktach usługowych i miejscach w pobliżu wymagają wybranego celu.'
  };
  panel.querySelectorAll('[data-tab]').forEach(button => button.addEventListener('click', () => {
    panel.querySelectorAll('[data-tab]').forEach(item => item.classList.toggle('active', item === button));
    panel.querySelector('#mtc-nav-desc').textContent = descriptions[button.dataset.tab];
  }));

  const modes = ['Transport','Samochód','Pieszo','Rower'];
  let modeIndex = 0;
  panel.querySelector('#mtc-nav-mode').addEventListener('click', () => {
    modeIndex = (modeIndex + 1) % modes.length;
    panel.querySelector('#mtc-nav-mode').textContent = '▣  ' + modes[modeIndex] + '　⌄';
  });
  panel.querySelector('#mtc-nav-start').addEventListener('click', () => {
    const destination = panel.querySelector('#mtc-nav-destination').value.trim();
    if (!destination) {
      panel.querySelector('#mtc-nav-destination').focus();
      panel.querySelector('#mtc-nav-desc').textContent = 'Najpierw wpisz adres lub nazwę celu podróży.';
      return;
    }
    const travelMode = modeIndex === 2 ? 'walking' : modeIndex === 3 ? 'bicycling' : 'driving';
    const url = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(destination) + '&travelmode=' + travelMode;
    window.open(url, '_blank', 'noopener,noreferrer');
  });
})();
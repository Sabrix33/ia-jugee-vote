(() => {
  const waiting = document.getElementById('waiting');
  const content = document.getElementById('resultContent');
  const bars = document.getElementById('bars');
  const totalEl = document.getElementById('total');
  const errorEl = document.getElementById('error');
  function draw(result) {
    totalEl.textContent = result.total ?? 0; bars.innerHTML = '';
    (result.results || []).forEach((item) => {
      const row = document.createElement('div'); row.className = 'result-row';
      const top = document.createElement('div'); top.className = 'result-top';
      const label = document.createElement('b'); label.textContent = IA_VOTE.label(item.option_id);
      const pct = document.createElement('strong'); pct.textContent = `${item.percent}%`;
      top.append(label, pct);
      const track = document.createElement('div'); track.className = 'bar';
      const fill = document.createElement('span'); fill.style.width = `${item.percent}%`; track.append(fill);
      const meta = document.createElement('div'); meta.className = 'result-meta';
      const count = document.createElement('span'); count.textContent = `${item.count} vote(s)`;
      const share = document.createElement('span'); share.textContent = ' '; meta.append(count, share);
      row.append(top, track, meta); bars.append(row);
    });
    waiting.classList.add('hidden'); content.classList.remove('hidden'); errorEl.textContent = '';
  }
  async function load() {
    try {
      const data = await IA_VOTE.rpc('get_public_results');
      if (data?.visible) draw(data); else { waiting.classList.remove('hidden'); content.classList.add('hidden'); }
    } catch (e) { errorEl.textContent = e.message || 'Impossible de charger les résultats.'; }
  }
  load(); setInterval(load, 5000);
})();

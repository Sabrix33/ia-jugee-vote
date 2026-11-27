(() => {
  const loginPanel = document.getElementById('loginPanel');
  const dashboard = document.getElementById('dashboard');
  const loginForm = document.getElementById('loginForm');
  const loginFeedback = document.getElementById('loginFeedback');
  const pinInput = document.getElementById('pinInput');
  let pin = sessionStorage.getItem('ia-jugee-admin-pin') || '';
  let qr = null;
  function showDashboard() { loginPanel.classList.add('hidden'); dashboard.classList.remove('hidden'); }
  function renderResults(data) {
    document.getElementById('total').textContent = data.total;
    const voting = document.getElementById('votingStatus');
    voting.textContent = data.voting_open ? 'Vote ouvert' : 'Vote clôturé'; voting.classList.toggle('closed', !data.voting_open);
    document.getElementById('resultStatus').textContent = data.results_visible ? 'Résultats visibles au public' : 'Résultats masqués au public';
    document.getElementById('toggleVoting').textContent = data.voting_open ? 'Clôturer le vote' : 'Rouvrir le vote';
    document.getElementById('toggleResults').textContent = data.results_visible ? 'Masquer les résultats' : 'Afficher les résultats';
    const host = document.getElementById('bars'); host.innerHTML = '';
    document.getElementById('noVotes').classList.toggle('hidden', data.total > 0);
    (data.results || []).forEach(item => {
      const row = document.createElement('div'); row.className = 'result-row';
      const top = document.createElement('div'); top.className = 'result-top';
      const label = document.createElement('b'); label.textContent = IA_VOTE.label(item.option_id);
      const val = document.createElement('strong'); val.textContent = `${item.count} · ${item.percent}%`;
      top.append(label, val);
      const track = document.createElement('div'); track.className = 'bar'; const fill = document.createElement('span'); fill.style.width = `${item.percent}%`; track.append(fill);
      row.append(top, track); host.append(row);
    });
  }
  async function load() {
    const data = await IA_VOTE.rpc('get_admin_summary', { p_pin: pin });
    if (!data?.success) throw new Error('Code administrateur incorrect.');
    renderResults(data);
  }
  async function init() {
    if (!IA_VOTE.isConfigured) return;
    try { await load(); showDashboard(); } catch (_) { sessionStorage.removeItem('ia-jugee-admin-pin'); pin = ''; }
  }
  loginForm.addEventListener('submit', async e => {
    e.preventDefault(); loginFeedback.textContent = ''; pin = pinInput.value.trim();
    try { await load(); sessionStorage.setItem('ia-jugee-admin-pin', pin); showDashboard(); }
    catch (err) { loginFeedback.textContent = err.message || 'Code incorrect ou connexion impossible.'; }
  });
  document.getElementById('toggleVoting').addEventListener('click', () => action('toggle_voting'));
  document.getElementById('toggleResults').addEventListener('click', () => action('toggle_results'));
  document.getElementById('resetPoll').addEventListener('click', () => { if (confirm('Supprimer tous les votes et ouvrir une nouvelle session ? Cette action est irréversible.')) action('reset'); });
  document.getElementById('logout').addEventListener('click', () => { sessionStorage.removeItem('ia-jugee-admin-pin'); pin = ''; dashboard.classList.add('hidden'); loginPanel.classList.remove('hidden'); pinInput.value = ''; });
  async function action(name) {
    try { const res = await IA_VOTE.rpc('admin_action', { p_pin: pin, p_action: name }); if (!res?.success) throw new Error(res?.message || 'Action impossible.'); await load(); }
    catch (e) { alert(e.message || 'Erreur lors de l’action.'); }
  }
  const voteUrl = new URL('./', location.href).href;
  document.getElementById('voteUrl').textContent = voteUrl;
  document.getElementById('copyUrl').addEventListener('click', async () => { try { await navigator.clipboard.writeText(voteUrl); alert('Lien copié.'); } catch (_) { prompt('Copiez ce lien :', voteUrl); } });
  if (window.QRCode) qr = new QRCode(document.getElementById('qrcode'), { text: voteUrl, width: 180, height: 180, colorDark: '#101c32', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.H });
  init(); setInterval(() => { if (!dashboard.classList.contains('hidden') && pin) load().catch(e => console.warn(e)); }, 4000);
})();

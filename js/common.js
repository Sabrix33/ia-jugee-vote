(function () {
  const cfg = window.IA_VOTE_CONFIG || {};
  const missing = !cfg.SUPABASE_URL || !cfg.SUPABASE_PUBLISHABLE_KEY || cfg.SUPABASE_PUBLISHABLE_KEY.includes('PASTE_');
  window.IA_VOTE = {
    options: [
      { id: 'uber', label: 'L’entreprise (Uber)' },
      { id: 'operator', label: 'L’opérateur humain chargé de la surveillance' },
      { id: 'engineers', label: 'Les concepteurs et ingénieurs du système' },
      { id: 'shared', label: 'Une responsabilité partagée entre plusieurs acteurs' },
      { id: 'ai', label: 'L’intelligence artificielle elle-même' }
    ],
    isConfigured: !missing,
    client: missing ? null : window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_PUBLISHABLE_KEY),
    showConfigWarning() {
      const box = document.getElementById('configWarning');
      if (box && missing) {
        box.classList.remove('hidden');
        box.textContent = 'Configuration incomplète : ouvrez config.js et remplacez PASTE_SB_PUBLISHABLE_KEY_HERE par votre clé sb_publishable_ Supabase.';
      }
    },
    voterId(roundId) {
      const key = 'ia-jugee-voter-' + roundId;
      let id = localStorage.getItem(key);
      if (!id) { id = crypto.randomUUID(); localStorage.setItem(key, id); }
      return id;
    },
    async rpc(name, args) {
      if (!this.client) throw new Error('Le site n’est pas encore configuré avec la clé publique Supabase.');
      const { data, error } = await this.client.rpc(name, args || {});
      if (error) throw error;
      return data;
    },
    label(id) { return this.options.find(o => o.id === id)?.label || id; }
  };
  window.IA_VOTE.showConfigWarning();
})();

(() => {
  const form = document.getElementById('voteForm');
  const feedback = document.getElementById('feedback');
  const submitBtn = document.getElementById('submitBtn');
  const success = document.getElementById('successPanel');
  const closed = document.getElementById('closedPanel');
  const resultsLink = document.getElementById('resultsLinkPanel');
  let roundId = null;
  let sent = false;
  const keyDone = () => 'ia-jugee-done-' + roundId;

  async function refresh() {
    try {
      const status = await IA_VOTE.rpc('get_public_status');
      roundId = status.round_id;
      const done = localStorage.getItem(keyDone()) === 'yes';
      if (status.results_visible) {
        form.classList.add('hidden'); success.classList.add('hidden'); closed.classList.add('hidden');
        resultsLink.classList.remove('hidden');
      } else if (!status.voting_open) {
        form.classList.add('hidden'); success.classList.add('hidden'); closed.classList.remove('hidden'); resultsLink.classList.add('hidden');
      } else if (done) {
        form.classList.add('hidden'); success.classList.remove('hidden'); closed.classList.add('hidden'); resultsLink.classList.add('hidden');
      } else {
        form.classList.remove('hidden'); success.classList.add('hidden'); closed.classList.add('hidden'); resultsLink.classList.add('hidden');
      }
    } catch (e) {
      feedback.textContent = e.message || 'Connexion impossible. Vérifiez votre connexion Internet.';
    }
  }
  form.addEventListener('submit', async (event) => {
    event.preventDefault(); feedback.textContent = '';
    const selected = form.querySelector('input[name="choice"]:checked');
    if (!selected) { feedback.textContent = 'Veuillez sélectionner une réponse.'; return; }
    if (!roundId) { feedback.textContent = 'Connexion au vote en cours. Réessayez dans un instant.'; return; }
    submitBtn.disabled = true; submitBtn.textContent = 'Enregistrement…';
    try {
      const result = await IA_VOTE.rpc('submit_vote', { p_option: selected.value, p_voter_id: IA_VOTE.voterId(roundId) });
      if (!result || result.success !== true) {
        if (result?.message === 'already_voted') throw new Error('Un vote a déjà été enregistré depuis ce navigateur.');
        if (result?.message === 'voting_closed') throw new Error('Le vote est actuellement clôturé.');
        throw new Error(result?.message || 'Le vote n’a pas pu être enregistré.');
      }
      localStorage.setItem(keyDone(), 'yes'); form.classList.add('hidden'); success.classList.remove('hidden');
    } catch (e) { feedback.textContent = e.message || 'Erreur lors de l’enregistrement.'; submitBtn.disabled = false; submitBtn.innerHTML = 'Valider mon vote <span aria-hidden="true">→</span>'; }
  });
  refresh(); setInterval(refresh, 6000);
})();

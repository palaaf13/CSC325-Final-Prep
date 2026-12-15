/* Progress is saved in this browser only. */
window.StudyProgress = (() => {
  const key = "csc325-progress";
  const blank = () => ({ tests: 0, best: 0, cards: 0 });
  function get() {
    try { return { ...blank(), ...JSON.parse(localStorage.getItem(key) || "{}") }; }
    catch { return blank(); }
  }
  function save(progress) {
    try { localStorage.setItem(key, JSON.stringify(progress)); } catch { /* Storage may be disabled. */ }
    render();
  }
  function recordTest(percent) { const progress = get(); progress.tests += 1; progress.best = Math.max(progress.best, percent); save(progress); }
  function recordCard() { const progress = get(); progress.cards += 1; save(progress); }
  function reset() { try { localStorage.removeItem(key); } catch { /* Storage may be disabled. */ } render(); }
  function render() {
    const tests = document.querySelector("#tests-completed");
    if (!tests) return;
    const progress = get();
    tests.textContent = progress.tests;
    document.querySelector("#best-score").textContent = progress.tests ? `${progress.best}%` : "—";
    document.querySelector("#cards-reviewed").textContent = progress.cards;
    const momentum = Math.min(100, progress.tests * 12 + progress.cards * 2);
    document.querySelector("#progress-bar").style.width = `${momentum}%`;
    document.querySelector("#progress-bar").parentElement.setAttribute("aria-valuenow", momentum);
    document.querySelector("#progress-label").textContent = momentum ? `${momentum}% momentum` : "Ready to begin";
  }
  return { get, recordTest, recordCard, reset, render };
})();

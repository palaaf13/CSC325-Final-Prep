(() => {
  const questions = window.TEMP_QUESTION_BANK || [];
  const cards = window.TEMP_FLASHCARDS || [];
  const modules = window.COURSE_MODULES || [];
  const $ = (selector) => document.querySelector(selector);
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  let session = [];
  let answers = [];
  let questionIndex = 0;
  let cardIndex = 0;
  let visibleCards = cards.slice();
  const reviewedCards = new Set();

  function showView(id) {
    document.querySelectorAll(".view").forEach((view) => view.classList.toggle("active", view.id === id));
    document.querySelectorAll("nav [data-view]").forEach((button) => button.classList.toggle("current", button.dataset.view === id));
    if (id === "flashcards") renderCard();
    if (id === "dashboard") StudyProgress.render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function populateModules() {
    const selects = [$("#module-select"), $("#flash-module")];
    selects.forEach((select) => modules.forEach((module) => {
      const option = document.createElement("option"); option.value = module.id; option.textContent = `Module ${module.id} · ${module.title}`; select.append(option);
    }));
    $("#module-grid").innerHTML = modules.map((module) => `<article class="card module-card"><span class="module-number">${module.id}</span><p class="eyebrow">COURSE MODULE</p><h2>${escapeHtml(module.title)}</h2><p>${escapeHtml(module.description)}</p><button class="text-button" data-module-practice="${module.id}">Practice this topic →</button></article>`).join("");
    $("#dashboard-modules").innerHTML = modules.slice(0, 3).map((module) => `<button class="topic-link" data-module-practice="${module.id}">Module ${module.id} · ${escapeHtml(module.title)} <span>→</span></button>`).join("");
  }
  function updateAvailable() {
    const chosen = $("#module-select").value;
    const count = chosen === "all" ? questions.length : questions.filter((question) => question.module === Number(chosen)).length;
    const requested = $("#quantity-select").value;
    const target = requested === "all" ? count : Number(requested);
    $("#available-count").textContent = target > count
      ? `Starter bank · ${count} of ${target} requested questions available`
      : `Starter question bank · ${count} question${count === 1 ? "" : "s"} available`;
  }
  function beginTest({ exam = false, module = null } = {}) {
    const selectedModule = module ?? $("#module-select").value;
    const pool = selectedModule === "all" ? questions.slice() : questions.filter((question) => question.module === Number(selectedModule));
    if (!pool.length) return;
    const requested = exam ? pool.length : $("#quantity-select").value === "all" ? pool.length : Number($("#quantity-select").value);
    session = pool.sort(() => Math.random() - 0.5).slice(0, Math.min(requested, pool.length));
    answers = Array(session.length).fill(null);
    questionIndex = 0;
    $("#test-setup").classList.add("hidden"); $("#test-results").classList.add("hidden"); $("#test-play").classList.remove("hidden");
    $("#test-module").textContent = selectedModule === "all" ? "MIXED PRACTICE" : `MODULE ${selectedModule}`;
    renderQuestion(); showView("practice");
  }
  function renderQuestion() {
    const question = session[questionIndex];
    $("#question-count").textContent = `${questionIndex + 1} of ${session.length}`;
    $("#question-number").textContent = `QUESTION ${String(questionIndex + 1).padStart(2, "0")}`;
    $("#question-text").textContent = question.prompt;
    $("#test-progress").style.width = `${((questionIndex + 1) / session.length) * 100}%`;
    $("#answer-list").innerHTML = question.choices.map((choice, index) => `<button class="answer-option${answers[questionIndex] === index ? " selected" : ""}" data-answer="${index}" aria-pressed="${answers[questionIndex] === index}"><span class="choice-letter">${String.fromCharCode(65 + index)}</span><span>${escapeHtml(choice)}</span></button>`).join("");
    $("[data-action='previous-question']").disabled = questionIndex === 0;
    $("[data-action='next-question']").classList.toggle("hidden", questionIndex === session.length - 1);
    $("[data-action='submit-test']").classList.toggle("hidden", questionIndex !== session.length - 1);
  }
  function submitTest() {
    const correct = session.reduce((total, question, index) => total + (answers[index] === question.answer ? 1 : 0), 0);
    const percent = Math.round((correct / session.length) * 100);
    StudyProgress.recordTest(percent);
    $("#test-play").classList.add("hidden"); $("#test-results").classList.remove("hidden");
    $("#result-score").textContent = `${correct} / ${session.length}`; $("#result-percent").textContent = `${percent}%`;
    $("#result-message").textContent = percent >= 80 ? "Strong work. Keep building on what you know." : "Review the explanations below, then try another focused session.";
    $("#result-review").innerHTML = session.map((question, index) => {
      const right = answers[index] === question.answer;
      return `<div class="review-item ${right ? "correct" : "incorrect"}"><strong>${right ? "✓ Correct" : "✕ Review"} · ${escapeHtml(question.prompt)}</strong><p>Your answer: ${answers[index] === null ? "Not answered" : escapeHtml(question.choices[answers[index]])}</p>${right ? "" : `<p>Correct answer: ${escapeHtml(question.choices[question.answer])}</p>`}</div>`;
    }).join("");
  }
  function renderCard() {
    if (!visibleCards.length) return;
    const card = visibleCards[cardIndex];
    $("#flash-module-label").textContent = `MODULE ${card.module}`;
    $("#flash-term").textContent = card.term;
    $("#flash-definition").textContent = card.definition;
    $("#flash-definition").classList.add("hidden"); $("#flash-hint").classList.remove("hidden");
    $("#flashcard").classList.remove("flipped"); $("#flash-count").textContent = `${cardIndex + 1} / ${visibleCards.length}`;
  }
  function filterCards() {
    const module = $("#flash-module").value;
    visibleCards = module === "all" ? cards.slice() : cards.filter((card) => card.module === Number(module));
    cardIndex = 0; renderCard();
  }
  function nextCard(direction) { if (!visibleCards.length) return; cardIndex = (cardIndex + direction + visibleCards.length) % visibleCards.length; renderCard(); }

  document.addEventListener("click", (event) => {
    const viewButton = event.target.closest("[data-view]");
    if (viewButton) { event.preventDefault(); showView(viewButton.dataset.view); return; }
    const moduleButton = event.target.closest("[data-module-practice]");
    if (moduleButton) { $("#module-select").value = moduleButton.dataset.modulePractice; updateAvailable(); beginTest({ module: moduleButton.dataset.modulePractice }); return; }
    const answerButton = event.target.closest("[data-answer]");
    if (answerButton) { answers[questionIndex] = Number(answerButton.dataset.answer); renderQuestion(); return; }
    const button = event.target.closest("[data-action]"); if (!button) return;
    switch (button.dataset.action) {
      case "start-practice": showView("practice"); break;
      case "start-exam": beginTest({ exam: true }); break;
      case "begin-test": beginTest(); break;
      case "previous-question": questionIndex = Math.max(0, questionIndex - 1); renderQuestion(); break;
      case "next-question": questionIndex = Math.min(session.length - 1, questionIndex + 1); renderQuestion(); break;
      case "submit-test": submitTest(); break;
      case "retake-test": $("#test-results").classList.add("hidden"); $("#test-setup").classList.remove("hidden"); showView("practice"); break;
      case "reset-progress": StudyProgress.reset(); break;
      case "flip-card": {
        const key = `${cardIndex}:${visibleCards[cardIndex].term}`;
        $("#flashcard").classList.toggle("flipped"); $("#flash-definition").classList.toggle("hidden"); $("#flash-hint").classList.toggle("hidden");
        if (!reviewedCards.has(key)) { reviewedCards.add(key); StudyProgress.recordCard(); }
        break;
      }
      case "previous-card": nextCard(-1); break;
      case "next-card": nextCard(1); break;
      case "shuffle-cards": visibleCards.sort(() => Math.random() - 0.5); cardIndex = 0; renderCard(); break;
    }
  });
  $("#module-select").addEventListener("change", updateAvailable);
  $("#quantity-select").addEventListener("change", updateAvailable);
  $("#flash-module").addEventListener("change", filterCards);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") showView("dashboard");
    if (["ArrowLeft", "ArrowRight"].includes(event.key) && $("#flashcards").classList.contains("active")) nextCard(event.key === "ArrowRight" ? 1 : -1);
  });
  populateModules(); updateAvailable(); renderCard(); StudyProgress.render();
})();

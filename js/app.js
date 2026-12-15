(() => {
  const questions = window.TEMP_QUESTION_BANK || [];
  const cards = window.TEMP_FLASHCARDS || [];
  const modules = window.COURSE_MODULES || [];
  const $ = (selector) => document.querySelector(selector);
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  let mode = null;
  let chosenModule = "all";
  let chosenQuantity = "10";
  let session = [];
  let answers = [];
  let questionIndex = 0;
  let resultRecorded = false;
  let cardIndex = 0;
  let visibleCards = cards.slice();
  let incorrectOnly = false;
  const reviewedCards = new Set();

  function shuffled(items) {
    const result = items.slice();
    for (let i = result.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
  function shuffleQuestionChoices(question) {
    const choices = shuffled(question.choices);
    const correctChoice = question.choices[question.answer];
    return {
      ...question,
      choices,
      answer: choices.indexOf(correctChoice)
    };
  }
  function showView(id) {
    document.querySelectorAll(".view").forEach((view) => view.classList.toggle("active", view.id === id));
    document.querySelectorAll("nav [data-view]").forEach((button) => button.classList.toggle("current", button.dataset.view === id));
    if (id === "practice") showModePicker();
    if (id === "flashcards") renderCard();
    if (id === "dashboard") StudyProgress.render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function showModePicker() {
    $("#mode-picker").classList.remove("hidden");
    $("#test-setup").classList.add("hidden");
    $("#test-play").classList.add("hidden");
    $("#test-results").classList.add("hidden");
  }
  function showSetup(selectedMode) {
    mode = selectedMode;
    $("#mode-picker").classList.add("hidden");
    $("#test-play").classList.add("hidden");
    $("#test-results").classList.add("hidden");
    $("#test-setup").classList.remove("hidden");
    $("#selected-mode").textContent = mode === "study" ? "STUDY MODE · ANSWERS AND EXPLANATIONS AFTER EACH RESPONSE" : "EXAM MODE · ANSWERS REVEALED AFTER SUBMISSION";
    $("#module-select").value = chosenModule;
    $("#quantity-select").value = chosenQuantity;
    updateAvailable();
  }
  function populateModules() {
    [$("#module-select"), $("#flash-module")].forEach((select) => modules.forEach((module) => {
      const option = document.createElement("option");
      option.value = module.id;
      option.textContent = `Module ${module.id} · ${module.title}`;
      select.append(option);
    }));
    $("#module-grid").innerHTML = modules.map((module) => `<article class="card module-card"><span class="module-number">${module.id}</span><p class="eyebrow">${questions.filter((question) => question.module === module.id).length} QUESTIONS · ${cards.filter((card) => card.module === module.id).length} CARDS</p><h2>${escapeHtml(module.title)}</h2><p>${escapeHtml(module.description)}</p><button class="text-button" data-module-practice="${module.id}">Practice this topic →</button></article>`).join("");
    $("#dashboard-modules").innerHTML = modules.filter((module) => questions.some((question) => question.module === module.id)).map((module) => `<button class="topic-link" data-module-practice="${module.id}">Module ${module.id} · ${escapeHtml(module.title)} <span>→</span></button>`).join("");
  }
  function selectedPool() {
    return chosenModule === "all" ? questions : questions.filter((question) => question.module === Number(chosenModule));
  }
  function updateAvailable() {
    if (!$("#module-select")) return;
    chosenModule = $("#module-select").value;
    chosenQuantity = $("#quantity-select").value;
    const count = selectedPool().length;
    const target = chosenQuantity === "all" ? count : Number(chosenQuantity);
    $("#available-count").textContent = target > count
      ? `${count} question${count === 1 ? "" : "s"} available in this selection (up to ${target} requested).`
      : `${count} question${count === 1 ? "" : "s"} available in this selection.`;
  }
  function beginTest(options = {}) {
    if (options.exam) {
      mode = "exam";
      chosenModule = "all";
      chosenQuantity = "70";
    } else {
      chosenModule = $("#module-select").value;
      chosenQuantity = $("#quantity-select").value;
    }
    const pool = chosenModule === "all" ? questions : questions.filter((question) => question.module === Number(chosenModule));
    if (!pool.length) return;
    const requested = chosenQuantity === "all" ? pool.length : Number(chosenQuantity);
    session = shuffled(pool)
      .slice(0, Math.min(requested, pool.length))
      .map(shuffleQuestionChoices);
    answers = Array(session.length).fill(null);
    questionIndex = 0;
    resultRecorded = false;
    $("#mode-picker").classList.add("hidden");
    $("#test-setup").classList.add("hidden");
    $("#test-results").classList.add("hidden");
    $("#test-play").classList.remove("hidden");
    $("#test-module").textContent = `${mode === "study" ? "STUDY MODE" : "EXAM MODE"} · ${chosenModule === "all" ? "ALL MODULES" : `MODULE ${chosenModule}`}`;
    incorrectOnly = false;
    renderQuestion();
    showView("practice");
    $("#test-play").classList.remove("hidden");
    $("#mode-picker").classList.add("hidden");
  }
  function renderQuestion() {
    const question = session[questionIndex];
    if (!question) return;
    const selected = answers[questionIndex];
    const answered = selected !== null;
    const isCorrect = answered && selected === question.answer;
    $("#question-count").textContent = `${questionIndex + 1} of ${session.length} · ${answers.filter((answer) => answer !== null).length} answered`;
    $("#question-number").textContent = `QUESTION ${String(questionIndex + 1).padStart(2, "0")}`;
    $("#question-text").textContent = question.prompt;
    $("#test-progress").style.width = `${((questionIndex + 1) / session.length) * 100}%`;
    $("#test-progress").parentElement.setAttribute("aria-valuenow", Math.round(((questionIndex + 1) / session.length) * 100));
    $("#answer-list").innerHTML = question.choices.map((choice, index) => {
      const correctOption = mode === "study" && answered && index === question.answer;
      const wrongOption = mode === "study" && answered && index === selected && !isCorrect;
      const classes = ["answer-option", selected === index ? "selected" : "", correctOption ? "correct-answer" : "", wrongOption ? "wrong-answer" : ""].filter(Boolean).join(" ");
      return `<button class="${classes}" data-answer="${index}" aria-pressed="${selected === index}"${mode === "study" && answered ? " disabled" : ""}><span class="choice-letter">${String.fromCharCode(65 + index)}</span><span>${escapeHtml(choice)}</span></button>`;
    }).join("");
    const feedback = $("#study-feedback");
    feedback.classList.toggle("hidden", mode !== "study" || !answered);
    feedback.classList.toggle("is-correct", isCorrect);
    feedback.classList.toggle("is-incorrect", !isCorrect);
    if (mode === "study" && answered) {
      feedback.innerHTML = `<strong>${isCorrect ? "Correct" : "Not quite"}</strong>${isCorrect ? "" : `<p><b>Correct answer:</b> ${escapeHtml(question.choices[question.answer])}</p>`}${question.explanation ? `<p>${escapeHtml(question.explanation)}</p>` : ""}${question.source ? `<small>Source: ${escapeHtml(question.source)}</small>` : ""}`;
    } else feedback.innerHTML = "";
    $("[data-action='previous-question']").disabled = questionIndex === 0;
    const next = $("[data-action='next-question']");
    next.classList.toggle("hidden", mode === "exam" && questionIndex === session.length - 1);
    next.textContent = mode === "study" && questionIndex === session.length - 1 ? "Finish session →" : "Next →";
    $("[data-action='submit-test']").classList.toggle("hidden", mode !== "exam");
  }
  function showResults() {
    const correct = session.reduce((total, question, index) => total + (answers[index] === question.answer ? 1 : 0), 0);
    const percent = Math.round((correct / session.length) * 100);
    if (!resultRecorded) {
      StudyProgress.recordTest(percent);
      resultRecorded = true;
    }
    $("#test-play").classList.add("hidden");
    $("#test-setup").classList.add("hidden");
    $("#test-results").classList.remove("hidden");
    $("#result-score").textContent = `${correct} / ${session.length}`;
    $("#result-percent").textContent = `${percent}%`;
    $("#result-message").textContent = `${correct} correct · ${session.length - correct} to review${answers.some((answer) => answer === null) ? " · unanswered questions count as incorrect" : ""}.`;
    incorrectOnly = false;
    renderReview();
  }
  function renderReview() {
    const entries = session.map((question, index) => ({ question, index, correct: answers[index] === question.answer }));
    const shown = incorrectOnly ? entries.filter((entry) => !entry.correct) : entries;
    $("#review-toggle").classList.toggle("hidden", !entries.some((entry) => !entry.correct));
    $("#review-toggle").textContent = incorrectOnly ? "Show all answers" : "Show incorrect only";
    $("#result-review").innerHTML = shown.length ? shown.map(({ question, index, correct }) => `<div class="review-item ${correct ? "correct" : "incorrect"}"><strong>${correct ? "✓ Correct" : "✕ Review"} · ${escapeHtml(question.prompt)}</strong><p>Your answer: ${answers[index] === null ? "Not answered" : escapeHtml(question.choices[answers[index]])}</p>${correct ? "" : `<p><b>Correct answer:</b> ${escapeHtml(question.choices[question.answer])}</p>`}${question.explanation ? `<p>${escapeHtml(question.explanation)}</p>` : ""}${question.source ? `<small>Source: ${escapeHtml(question.source)}</small>` : ""}</div>`).join("") : `<p class="empty-state">No incorrect answers this session. Nice work.</p>`;
  }
  function showQuestionForReview() {
    questionIndex = 0;
    $("#test-results").classList.add("hidden");
    $("#test-play").classList.remove("hidden");
    renderQuestion();
  }
  function renderCard() {
    if (!visibleCards.length) {
      $("#flash-module-label").textContent = "";
      $("#flash-term").textContent = "No cards for this module yet";
      $("#flash-definition").textContent = "";
      $("#flash-count").textContent = "0 / 0";
      return;
    }
    const card = visibleCards[cardIndex];
    $("#flash-module-label").textContent = `MODULE ${card.module}`;
    $("#flash-term").textContent = card.term;
    $("#flash-definition").textContent = card.definition;
    $("#flash-definition").classList.add("hidden");
    $("#flash-hint").classList.remove("hidden");
    $("#flashcard").classList.remove("flipped");
    $("#flash-count").textContent = `${cardIndex + 1} / ${visibleCards.length}`;
  }
  function filterCards() {
    const selected = $("#flash-module").value;
    visibleCards = selected === "all" ? cards.slice() : cards.filter((card) => card.module === Number(selected));
    cardIndex = 0;
    renderCard();
  }
  function nextCard(direction) {
    if (!visibleCards.length) return;
    cardIndex = (cardIndex + direction + visibleCards.length) % visibleCards.length;
    renderCard();
  }

  document.addEventListener("click", (event) => {
    const viewButton = event.target.closest("[data-view]");
    if (viewButton) { event.preventDefault(); showView(viewButton.dataset.view); return; }
    const moduleButton = event.target.closest("[data-module-practice]");
    if (moduleButton) {
      chosenModule = moduleButton.dataset.modulePractice;
      $("#module-select").value = chosenModule;
      showView("practice");
      return;
    }
    const modeButton = event.target.closest("[data-mode-choice]");
    if (modeButton) { showSetup(modeButton.dataset.modeChoice); return; }
    const answerButton = event.target.closest("[data-answer]");
    if (answerButton) {
      answers[questionIndex] = Number(answerButton.dataset.answer);
      renderQuestion();
      return;
    }
    const button = event.target.closest("[data-action]");
    if (!button) return;
    switch (button.dataset.action) {
      case "start-practice": showView("practice"); break;
      case "start-exam": beginTest({ exam: true }); break;
      case "change-mode": showModePicker(); break;
      case "begin-test": beginTest(); break;
      case "previous-question": questionIndex = Math.max(0, questionIndex - 1); renderQuestion(); break;
      case "next-question":
        if (questionIndex === session.length - 1) showResults();
        else { questionIndex = Math.min(session.length - 1, questionIndex + 1); renderQuestion(); }
        break;
      case "submit-test": {
        const unanswered = answers.filter((answer) => answer === null).length;
        $("#submit-dialog-message").textContent = unanswered ? `${unanswered} question${unanswered === 1 ? " is" : "s are"} unanswered and will count as incorrect. You can still go back and change answers before submitting.` : "You can still go back and change your answers before submitting.";
        $("#submit-dialog").showModal();
        break;
      }
      case "confirm-submit": event.preventDefault(); $("#submit-dialog").close(); showResults(); break;
      case "retake-test": beginTest(); break;
      case "review-responses": showQuestionForReview(); break;
      case "toggle-incorrect": incorrectOnly = !incorrectOnly; renderReview(); break;
      case "reset-progress": reviewedCards.clear(); StudyProgress.reset(); break;
      case "flip-card": {
        if (!visibleCards.length) break;
        const key = `${visibleCards[cardIndex].module}:${visibleCards[cardIndex].term}`;
        $("#flashcard").classList.toggle("flipped");
        $("#flash-definition").classList.toggle("hidden");
        $("#flash-hint").classList.toggle("hidden");
        if (!reviewedCards.has(key)) { reviewedCards.add(key); StudyProgress.recordCard(); }
        break;
      }
      case "previous-card": nextCard(-1); break;
      case "next-card": nextCard(1); break;
      case "shuffle-cards": visibleCards = shuffled(visibleCards); cardIndex = 0; renderCard(); break;
    }
  });
  $("#module-select").addEventListener("change", updateAvailable);
  $("#quantity-select").addEventListener("change", updateAvailable);
  $("#flash-module").addEventListener("change", filterCards);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !$("#submit-dialog").open) showView("dashboard");
    if (["ArrowLeft", "ArrowRight"].includes(event.key) && $("#flashcards").classList.contains("active")) nextCard(event.key === "ArrowRight" ? 1 : -1);
  });
  $("#submit-dialog").addEventListener("click", (event) => { if (event.target === $("#submit-dialog")) $("#submit-dialog").close(); });
  populateModules();
  updateAvailable();
  renderCard();
  StudyProgress.render();
})();

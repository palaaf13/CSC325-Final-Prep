# CSC325 Final Exam Prep

A responsive browser study app for CSC325 with Study Mode, Exam Mode, flashcards, module browsing, and browser-saved progress.

## Open the app

Open `index.html` in a modern browser. The app uses vanilla HTML, CSS, and JavaScript and is compatible with static hosting such as GitHub Pages.

## Project files

- `index.html` contains the dashboard, practice, flashcard, and module views.
- `css/style.css` contains the responsive dark theme.
- `js/app.js` handles navigation, study feedback, exam submission, scoring, and review.
- `js/questions.js` contains the shared, module-organized question bank.
- `js/flashcards.js` contains the module-filtered flashcards.
- `js/progress.js` stores progress in browser local storage.
- `study materials/` contains the lecture sources used for new questions and cards.

Study Mode reveals correctness and explanations after each answer. Exam Mode hides feedback until submission. The dedicated full exam starts Exam Mode with all 70 questions in randomized order. New Module 9, 11, and 12 questions include their lecture references in the question data.

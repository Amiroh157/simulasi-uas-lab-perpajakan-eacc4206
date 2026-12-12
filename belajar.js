(function () {
  'use strict';
  const { questions, flashcards, exercises, parseRupiah } = window.EaccStudy;
  const $ = (id) => document.getElementById(id);
  const storageKey = 'eacc4206-study-v1';
  const emptyState = () => ({ completed: [], answers: {}, numeric: {} });
  let state = emptyState();
  let storageAvailable = true;
  // Local storage is untrusted: retain only known IDs and valid choices.
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (stored && typeof stored === 'object') {
      if (Array.isArray(stored.completed)) state.completed = [...new Set(stored.completed.filter((n) => Number.isInteger(n) && n >= 1 && n <= 6))];
      for (const q of questions) {
        const value = stored.answers?.[q.id];
        if (Number.isInteger(value) && value >= 0 && value < q.options.length) state.answers[q.id] = value;
      }
      for (const e of exercises) {
        const value = stored.numeric?.[e.id];
        if (typeof value === 'string' && parseRupiah(value) !== null) state.numeric[e.id] = value;
      }
    }
  } catch { storageAvailable = false; }

  function showStorageNote() {
    $('storage-note').textContent = storageAvailable
      ? 'Progres dan jawaban disimpan hanya di browser ini, bukan dikirim ke server. Perangkat bersama dapat melihatnya.'
      : 'Penyimpanan browser tidak tersedia atau datanya rusak. Belajar tetap bisa; progres baru mungkin hilang setelah halaman ditutup.';
  }
  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify(state)); storageAvailable = true; }
    catch { storageAvailable = false; }
    showStorageNote();
  }
  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  const selected = (items) => items.filter((item) => $('module-filter').value === 'all' || item.module === Number($('module-filter').value));
  let quizIndex = 0;
  let flashIndex = 0;

  function renderProgress() {
    $('study-progress').value = state.completed.length;
    $('progress-text').textContent = `${state.completed.length}/6 modul`;
    document.querySelectorAll('[data-complete]').forEach((input) => {
      input.checked = state.completed.includes(Number(input.dataset.complete));
      input.closest('.module-card').classList.toggle('is-complete', input.checked);
    });
  }
  function filterSummaries() {
    const query = $('material-search').value.trim().toLocaleLowerCase('id');
    let count = 0;
    document.querySelectorAll('.module-card').forEach((card) => {
      const inModule = $('module-filter').value === 'all' || card.dataset.module === $('module-filter').value;
      const matches = card.textContent.toLocaleLowerCase('id').includes(query);
      card.hidden = !inModule || !matches;
      if (!card.hidden) {
        count++;
        if (query) card.open = true;
      }
    });
    $('search-status').textContent = `${count} rangkuman modul ditampilkan.${count === 0 ? ' Coba istilah lain atau pilih semua modul.' : ''} Pencarian hanya menyaring rangkuman; kuis dan kartu mengikuti pilihan modul.`;
  }
  function renderScore() {
    const list = selected(questions);
    const answered = list.filter((q) => Object.hasOwn(state.answers, q.id));
    const correct = answered.filter((q) => state.answers[q.id] === q.answer).length;
    $('quiz-score').textContent = `${answered.length}/${list.length} soal dijawab · ${correct} benar${answered.length ? ` · Skor ${Math.round(correct / list.length * 100)}/100` : ''}.`;
  }
  function renderQuiz(moveFocus = false) {
    const list = selected(questions);
    const q = list[quizIndex];
    const panel = $('quiz-panel');
    panel.replaceChildren();
    const done = Object.hasOwn(state.answers, q.id);
    panel.append(el('p', `Modul ${q.module} · Pilihan ganda`, 'eyebrow'));
    const form = el('form');
    const fieldset = el('fieldset');
    const legend = el('legend', q.question);
    legend.tabIndex = -1;
    fieldset.append(legend);
    q.options.forEach((option, index) => {
      const label = el('label', undefined, 'quiz-option');
      const input = el('input');
      input.type = 'radio';
      input.name = 'quiz-answer';
      input.value = index;
      input.required = true;
      input.checked = done && state.answers[q.id] === index;
      input.disabled = done;
      label.append(input, el('span', option));
      fieldset.append(label);
    });
    const button = el('button', done ? 'Jawaban sudah diperiksa' : 'Periksa jawaban', 'button');
    button.type = 'submit';
    button.disabled = done;
    form.append(fieldset, button);
    const feedback = el('div');
    feedback.setAttribute('role', 'status');
    function showFeedback() {
      const correct = state.answers[q.id] === q.answer;
      feedback.className = `feedback${correct ? ' correct' : ''}`;
      feedback.replaceChildren(el('strong', correct ? 'Benar. ' : 'Belum tepat. '), el('span', `Jawaban: ${q.options[q.answer]}. ${q.explanation} `));
      const link = el('a', `Baca rangkuman modul ${q.module}`);
      link.href = `#modul-${q.module}`;
      feedback.append(link);
    }
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const value = new FormData(form).get('quiz-answer');
      if (value === null || Object.hasOwn(state.answers, q.id)) return;
      state.answers[q.id] = Number(value);
      save();
      form.querySelectorAll('input').forEach((input) => { input.disabled = true; });
      button.disabled = true;
      button.textContent = 'Jawaban sudah diperiksa';
      showFeedback();
      renderScore();
    });
    panel.append(form, feedback);
    if (done) showFeedback();
    $('quiz-position').textContent = `${quizIndex + 1} / ${list.length}`;
    $('quiz-prev').disabled = quizIndex === 0;
    $('quiz-next').disabled = quizIndex === list.length - 1;
    renderScore();
    if (moveFocus) legend.focus();
  }
  function renderFlash(moveFocus = false) {
    const list = selected(flashcards);
    const card = list[flashIndex];
    $('flash-position').textContent = `Modul ${card.module} · Kartu ${flashIndex + 1}/${list.length}`;
    $('flash-question').textContent = card.question;
    $('flash-question').tabIndex = -1;
    $('flash-answer').textContent = card.answer;
    $('flash-answer').hidden = true;
    $('flash-reveal').textContent = 'Lihat jawaban';
    $('flash-reveal').setAttribute('aria-expanded', 'false');
    $('flash-prev').disabled = flashIndex === 0;
    $('flash-next').disabled = flashIndex === list.length - 1;
    if (moveFocus) $('flash-question').focus();
  }
  function renderExercises() {
    const container = $('numeric-exercises');
    container.replaceChildren();
    selected(exercises).forEach((exercise) => {
      const card = el('article', undefined, 'practice-card');
      card.append(el('p', `Modul ${exercise.module}`, 'eyebrow'), el('h4', exercise.title), el('p', exercise.question));
      const form = el('form');
      const label = el('label', 'Jawaban (rupiah penuh)', 'numeric-label');
      const input = el('input');
      input.type = 'text';
      input.inputMode = 'numeric';
      input.autocomplete = 'off';
      input.required = true;
      input.maxLength = 30;
      input.placeholder = 'Contoh: 2.000.000';
      const result = el('div');
      result.id = `result-${exercise.id}`;
      result.setAttribute('role', 'status');
      input.setAttribute('aria-describedby', result.id);
      label.append(input);
      const button = el('button', 'Periksa hitungan', 'button');
      button.type = 'submit';
      form.append(label, button);
      function check(value) {
        const amount = parseRupiah(value);
        if (amount === null) {
          result.className = 'feedback';
          result.textContent = 'Masukkan rupiah bulat tanpa Rp, koma, tanda minus, atau desimal. Titik hanya untuk kelompok ribuan, misalnya 2.000.000.';
          input.setAttribute('aria-invalid', 'true');
          return false;
        }
        input.removeAttribute('aria-invalid');
        const correct = amount === exercise.answer;
        result.className = `feedback${correct ? ' correct' : ''}`;
        result.replaceChildren(el('strong', correct ? 'Benar. ' : 'Belum tepat. '), el('span', exercise.steps + ' '));
        const link = el('a', 'Ulangi materi terkait');
        link.href = `#${exercise.topic}`;
        result.append(link);
        return true;
      }
      if (Object.hasOwn(state.numeric, exercise.id)) {
        input.value = state.numeric[exercise.id];
        check(input.value);
      }
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        if (check(input.value)) {
          state.numeric[exercise.id] = input.value.trim();
          save();
        }
      });
      card.append(form, result);
      container.append(card);
    });
  }

  $('module-filter').addEventListener('change', () => {
    quizIndex = 0;
    flashIndex = 0;
    filterSummaries();
    renderQuiz();
    renderFlash();
    renderExercises();
  });
  $('material-search').addEventListener('input', filterSummaries);
  document.querySelectorAll('[data-complete]').forEach((input) => {
    input.addEventListener('change', () => {
      const module = Number(input.dataset.complete);
      state.completed = state.completed.filter((n) => n !== module);
      if (input.checked) state.completed.push(module);
      save();
      renderProgress();
    });
    input.closest('label').hidden = false;
  });
  $('quiz-prev').addEventListener('click', () => { quizIndex--; renderQuiz(true); });
  $('quiz-next').addEventListener('click', () => { quizIndex++; renderQuiz(true); });
  $('retry-quiz').addEventListener('click', () => {
    if (!window.confirm('Hapus jawaban kuis untuk pilihan modul ini dan mulai lagi? Progres membaca dan latihan hitungan tidak dihapus.')) return;
    selected(questions).forEach((q) => { delete state.answers[q.id]; });
    save();
    quizIndex = 0;
    renderQuiz(true);
  });
  $('flash-prev').addEventListener('click', () => { flashIndex--; renderFlash(true); });
  $('flash-next').addEventListener('click', () => { flashIndex++; renderFlash(true); });
  $('flash-reveal').addEventListener('click', () => {
    const reveal = $('flash-answer').hidden;
    $('flash-answer').hidden = !reveal;
    $('flash-reveal').setAttribute('aria-expanded', String(reveal));
    $('flash-reveal').textContent = reveal ? 'Sembunyikan jawaban' : 'Lihat jawaban';
  });
  $('reset-study').addEventListener('click', () => {
    if (!window.confirm('Hapus seluruh progres membaca, jawaban kuis, dan jawaban hitungan di browser ini?')) return;
    state = emptyState();
    save();
    quizIndex = 0;
    flashIndex = 0;
    renderProgress();
    renderQuiz();
    renderFlash();
    renderExercises();
  });
  // A cross-module deep link must not remain hidden by the current filter.
  function revealLinkedModule() {
    const target = document.getElementById(location.hash.slice(1));
    if (!target?.classList.contains('module-card')) return;
    if (target.hidden) {
      $('module-filter').value = 'all';
      $('material-search').value = '';
      $('module-filter').dispatchEvent(new Event('change'));
    }
    target.open = true;
  }
  window.addEventListener('hashchange', revealLinkedModule);
  document.addEventListener('click', (event) => {
    if (event.target.closest('a[href^="#modul-"]')) revealLinkedModule();
  });
  document.querySelector('.study-tools').hidden = false;
  document.querySelector('.practice-area').hidden = false;
  showStorageNote();
  renderProgress();
  filterSummaries();
  renderQuiz();
  renderFlash();
  renderExercises();
  revealLinkedModule();
})();

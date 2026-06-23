(function () {
  "use strict";

  const Progress = {
    data: {
      totalXp: 0,
      completedUnits: [],
      activeUnitId: 1,
      unitStats: {}
    },

    load: function () {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const saved = JSON.parse(raw);
          this.data = Object.assign({}, this.data, saved);
        }
      } catch (err) {
        console.warn("进度读取失败", err);
      }
    },

    save: function () {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    },

    unlockAllUnits: function () {
      this.data.completedUnits = UNIT_META.slice(0, -1).map(function (unit) {
        return unit.id;
      });
      this.data.activeUnitId = AWAKENING_UNIT_ID;
      this.save();
    },

    isUnitCompleted: function (unitId) {
      return this.data.completedUnits.indexOf(unitId) !== -1;
    },

    getUnitState: function (unitId) {
      if (this.isUnitCompleted(unitId)) {
        return "completed";
      }
      if (unitId === this.data.activeUnitId) {
        return "active";
      }
      return "locked";
    },

    isUnitAccessible: function (unitId) {
      if (unitId > MAX_OPEN_UNIT_ID) {
        return false;
      }
      return this.isUnitCompleted(unitId) || unitId === this.data.activeUnitId;
    },

    completeUnit: function (unitId, correctCount, scoredTotal) {
      if (this.data.completedUnits.indexOf(unitId) === -1) {
        this.data.completedUnits.push(unitId);
      }

      this.data.unitStats[String(unitId)] = {
        correctCount: correctCount,
        scoredTotal: scoredTotal
      };

      if (unitId < UNIT_META.length && unitId === this.data.activeUnitId) {
        this.data.activeUnitId = unitId + 1;
      }

      this.save();
    }
  };

  const state = {
    currentScreen: "home",
    currentUnitId: 1,
    currentQuestionIndex: 0,
    selectedLetter: null,
    answers: [],
    totalXp: 0,
    chapterXp: 0,
    isReview: false,
    unit1Mode: false,
    cardIndex: 0,
    selectedLetters: [],
    fillAnswers: [],
    unit1Answers: [],
    unit1Summary: null,
    cardsAllViewed: false,
    unit1RetryMode: false,
    unit1RetryIndices: [],
    unit1RetryPointer: 0,
    unit1FeedbackVisible: false,
    unit1QuizProgressSaved: false
  };

  const screens = {
    home: document.getElementById("screen-home"),
    map: document.getElementById("screen-map"),
    intro: document.getElementById("screen-intro"),
    cards: document.getElementById("screen-cards"),
    question: document.getElementById("screen-question"),
    result: document.getElementById("screen-result"),
    unitSummary: document.getElementById("screen-unit-summary"),
    unitTask: document.getElementById("screen-unit-task"),
    complete: document.getElementById("screen-complete"),
    awakening: document.getElementById("screen-awakening")
  };

  const elements = {
    totalXp: document.getElementById("total-xp"),
    chapterTitle: document.getElementById("chapter-title"),
    chapterDesc: document.getElementById("chapter-desc"),
    chapterMetaCount: document.getElementById("chapter-meta-count"),
    chapterMetaXp: document.getElementById("chapter-meta-xp"),
    unitName: document.getElementById("unit-name"),
    questionType: document.getElementById("question-type"),
    progressFill: document.getElementById("progress-fill"),
    progressText: document.getElementById("progress-text"),
    questionText: document.getElementById("question-text"),
    optionsList: document.getElementById("options-list"),
    fillInputWrap: document.getElementById("fill-input-wrap"),
    btnQuestionBack: document.getElementById("btn-question-back"),
    btnSubmit: document.getElementById("btn-submit"),
    resultIcon: document.getElementById("result-icon"),
    resultTitle: document.getElementById("result-title"),
    resultMessage: document.getElementById("result-message"),
    resultCorrectAnswer: document.getElementById("result-correct-answer"),
    resultXp: document.getElementById("result-xp"),
    explanationText: document.getElementById("explanation-text"),
    btnNext: document.getElementById("btn-next"),
    completeUnitName: document.getElementById("complete-unit-name"),
    correctCount: document.getElementById("correct-count"),
    totalCount: document.getElementById("total-count"),
    earnedXp: document.getElementById("earned-xp"),
    accuracy: document.getElementById("accuracy"),
    btnNextUnit: document.getElementById("btn-next-unit"),
    cardsScreenTitle: document.getElementById("cards-screen-title"),
    cardsChapterLabel: document.getElementById("cards-chapter-label"),
    cardsProgress: document.getElementById("cards-progress"),
    cardTitle: document.getElementById("card-title"),
    cardBody: document.getElementById("card-body"),
    btnCardPrev: document.getElementById("btn-card-prev"),
    btnCardNext: document.getElementById("btn-card-next"),
    btnStartTraining: document.getElementById("btn-start-training"),
    unitSummaryScore: document.getElementById("unit-summary-score"),
    unitSummaryCount: document.getElementById("unit-summary-count"),
    unitSummaryPass: document.getElementById("unit-summary-pass"),
    unitWrongSection: document.getElementById("unit-wrong-section"),
    unitWrongList: document.getElementById("unit-wrong-list"),
    btnUnitTask: document.getElementById("btn-unit-task"),
    btnUnitRedo: document.getElementById("btn-unit-redo"),
    unit1MultiHint: document.getElementById("unit1-multi-hint"),
    unit1Feedback: document.getElementById("unit1-feedback"),
    unit1FeedbackStatus: document.getElementById("unit1-feedback-status"),
    unit1FeedbackCorrect: document.getElementById("unit1-feedback-correct"),
    unit1FeedbackExplanation: document.getElementById("unit1-feedback-explanation"),
    unit1QuestionNav: document.getElementById("unit1-question-nav"),
    btnUnit1PrevQ: document.getElementById("btn-unit1-prev-q"),
    btnUnit1NextQ: document.getElementById("btn-unit1-next-q"),
    unitTaskTitle: document.getElementById("unit-task-title"),
    unitTaskIntro: document.getElementById("unit-task-intro"),
    unitTaskSteps: document.getElementById("unit-task-steps"),
    unitTaskTip: document.getElementById("unit-task-tip"),
    awakeningNickname: document.getElementById("awakening-nickname"),
    awakeningReason: document.getElementById("awakening-reason"),
    btnGenerateAwakening: document.getElementById("btn-generate-awakening"),
    awakeningMessageWrap: document.getElementById("awakening-message-wrap"),
    awakeningMessageText: document.getElementById("awakening-message-text"),
    awakeningSurveyWrap: document.getElementById("awakening-survey-wrap"),
    btnSurvey: document.getElementById("btn-survey")
  };

  function getUnit1ActualIndex() {
    if (state.unit1RetryMode) {
      return state.unit1RetryIndices[state.unit1RetryPointer];
    }
    return state.currentQuestionIndex;
  }

  function getUnit1SessionTotal() {
    if (state.unit1RetryMode) {
      return state.unit1RetryIndices.length;
    }
    return FirstUnit.getQuestions().length;
  }

  function getUnit1SessionCurrent() {
    return state.unit1RetryMode
      ? state.unit1RetryPointer + 1
      : state.currentQuestionIndex + 1;
  }

  function isUnit1SessionLast() {
    if (state.unit1RetryMode) {
      return state.unit1RetryPointer >= state.unit1RetryIndices.length - 1;
    }
    return state.currentQuestionIndex >= FirstUnit.getQuestions().length - 1;
  }

  function initUnit1AnswersArray() {
    const total = FirstUnit.getQuestions().length;
    state.unit1Answers = new Array(total).fill(null);
  }

  function getUnit1Question() {
    const questions = FirstUnit.getQuestions();
    return questions[getUnit1ActualIndex()] || null;
  }

  function getUnit1SavedAnswer() {
    return state.unit1Answers[getUnit1ActualIndex()];
  }

  function showCardsToast(message) {
    const toast = document.getElementById("cards-toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("visible");
    clearTimeout(showCardsToast._timer);
    showCardsToast._timer = setTimeout(function () {
      toast.classList.remove("visible");
    }, 2200);
  }

  function hideUnit1Feedback() {
    state.unit1FeedbackVisible = false;
    elements.unit1Feedback.hidden = true;
    setUnit1NextButtonEnabled(false);
    setUnit1SubmitButtonEnabled(true);
  }

  function setUnit1SubmitButtonEnabled(enabled) {
    elements.btnSubmit.hidden = false;
    elements.btnSubmit.classList.toggle("is-disabled", !enabled);
    elements.btnSubmit.setAttribute("aria-disabled", enabled ? "false" : "true");
  }

  function setUnit1NextButtonEnabled(enabled) {
    elements.btnUnit1NextQ.hidden = false;
    elements.btnUnit1NextQ.classList.toggle("is-disabled", !enabled);
    elements.btnUnit1NextQ.classList.toggle("btn-card-nav--primary", enabled);
    elements.btnUnit1NextQ.setAttribute("aria-disabled", enabled ? "false" : "true");
  }

  function applyQuestionTypeBadge(type) {
    const label = getQuestionTypeLabel(type);
    elements.questionType.textContent = label;
    elements.questionType.className = "question-type-badge";

    if (type === "单选") {
      elements.questionType.classList.add("question-type-badge--single");
    } else if (type === "多选") {
      elements.questionType.classList.add("question-type-badge--multi");
    } else if (type === "判断") {
      elements.questionType.classList.add("question-type-badge--judge");
    } else if (type === "填空") {
      elements.questionType.classList.add("question-type-badge--fill");
    }
  }

  function restoreUnit1AnswerInputs(saved, question) {
    if (!saved) return;

    if (FirstUnit.isFillQuestion(question) && Array.isArray(saved.userAnswer)) {
      state.fillAnswers = saved.userAnswer.slice();
      const inputs = elements.fillInputWrap.querySelectorAll(".fill-input");
      inputs.forEach(function (input, index) {
        input.value = state.fillAnswers[index] || "";
      });
      return;
    }

    if (FirstUnit.isMultiQuestion(question)) {
      state.selectedLetters = String(saved.userAnswer || "")
        .split(",")
        .filter(Boolean)
        .sort();
      const items = elements.optionsList.querySelectorAll(".option-item");
      items.forEach(function (item) {
        item.classList.toggle(
          "multi-selected",
          state.selectedLetters.indexOf(item.dataset.letter) !== -1
        );
      });
      return;
    }

    state.selectedLetter = saved.userAnswer;
    const items = elements.optionsList.querySelectorAll(".option-item");
    items.forEach(function (item) {
      item.classList.toggle("selected", item.dataset.letter === saved.userAnswer);
    });
  }

  function showUnit1InlineFeedback(question, isCorrect, userAnswer) {
    state.unit1FeedbackVisible = true;
    elements.unit1Feedback.hidden = false;
    elements.unit1FeedbackStatus.textContent = isCorrect ? "答对了" : "答错了";
    elements.unit1FeedbackStatus.className =
      "unit1-feedback-status " +
      (isCorrect ? "unit1-feedback-status--ok" : "unit1-feedback-status--wrong");
    elements.unit1FeedbackCorrect.textContent =
      "正确答案：" + FirstUnit.formatCorrectAnswer(question);
    elements.unit1FeedbackExplanation.textContent = question.explanation || "暂无解析";

    setUnit1SubmitButtonEnabled(false);
    setUnit1NextButtonEnabled(true);
    elements.btnUnit1NextQ.textContent = isUnit1SessionLast() ? "查看结果" : "下一题";

    setUnit1InputsDisabled(true);
  }

  function setUnit1InputsDisabled(disabled) {
    elements.optionsList.querySelectorAll(".option-item").forEach(function (btn) {
      btn.disabled = disabled;
    });
    elements.fillInputWrap.querySelectorAll(".fill-input").forEach(function (input) {
      input.disabled = disabled;
    });
  }

  function getCurrentUnit() {
    return QuestionBank.getUnit(state.currentUnitId);
  }

  function getCurrentQuestion() {
    const unit = getCurrentUnit();
    if (!unit) return null;
    return unit.questions[state.currentQuestionIndex] || null;
  }

  function isExploreQuestion(question) {
    if (!question) return false;
    return !question.isStandard;
  }

  function normalizeAnswerLetters(answer) {
    return (answer || "")
      .toUpperCase()
      .replace(/[^A-F]/g, "")
      .split("")
      .filter(Boolean)
      .sort()
      .join("");
  }

  function navigateTo(screenName) {
    Object.values(screens).forEach(function (screen) {
      screen.classList.remove("active");
    });
    screens[screenName].classList.add("active");
    state.currentScreen = screenName;
    const content = screens[screenName].querySelector(".screen-content, .map-scroll");
    if (content) {
      content.scrollTop = 0;
    }
    if (screenName === "map") {
      renderMapProgress();
      requestAnimationFrame(function () {
        const activeNode = document.querySelector("#screen-map .map-node--active");
        if (activeNode) {
          activeNode.scrollIntoView({ block: "center", behavior: "auto" });
        }
      });
    }
  }

  function updateXpDisplay() {
    elements.totalXp.textContent = state.totalXp;
  }

  function persistXp() {
    Progress.data.totalXp = state.totalXp;
    Progress.save();
  }

  function updateIntro() {
    const unit = getCurrentUnit();
    if (!unit) return;

    const total = unit.questions.length;
    elements.chapterTitle.textContent = unit.displayName;
    elements.chapterDesc.textContent =
      "完成本单元 " + total + " 道题目，继续你的 AI 觉醒之旅。";
    elements.chapterMetaCount.textContent = "📝 " + total + " 道题目";
    elements.chapterMetaXp.textContent = "⭐ +" + total * XP_PER_QUESTION + " XP";
  }

  function enterUnit(unitId, isReview) {
    state.currentUnitId = unitId;
    state.isReview = !!isReview;

    if (unitId === FIRST_UNIT_ID) {
      state.unit1Mode = true;
      FirstUnit.load()
        .then(function () {
          state.cardIndex = 0;
          state.cardsAllViewed = false;
          renderCard();
          navigateTo("cards");
        })
        .catch(function (err) {
          console.error(err);
          alert("第一单元内容加载失败，请刷新后重试。");
        });
      return;
    }

    state.unit1Mode = false;
    updateIntro();
    navigateTo("intro");
  }

  function renderCard() {
    const cards = FirstUnit.getCards();
    const total = cards.length;
    const index = state.cardIndex;
    const card = cards[index];

    if (!card) return;

    if (index >= total - 1) {
      state.cardsAllViewed = true;
    }

    elements.cardsScreenTitle.textContent = FirstUnit.getCardsUnitTitle();
    elements.cardsChapterLabel.textContent = FirstUnit.getCardsChapter();
    elements.cardsProgress.textContent = index + 1 + " / " + total;
    elements.cardTitle.textContent = card.title;
    ContentFormat.renderCardBody(elements.cardBody, card.body);

    elements.btnCardPrev.disabled = index === 0;
    elements.btnCardNext.hidden = index >= total - 1;

    if (state.cardsAllViewed) {
      elements.btnStartTraining.classList.remove("is-disabled");
      elements.btnStartTraining.setAttribute("aria-disabled", "false");
    } else {
      elements.btnStartTraining.classList.add("is-disabled");
      elements.btnStartTraining.setAttribute("aria-disabled", "true");
    }
  }

  function goToPrevCard() {
    if (state.cardIndex > 0) {
      state.cardIndex--;
      renderCard();
    }
  }

  function goToNextCard() {
    const cards = FirstUnit.getCards();
    if (state.cardIndex < cards.length - 1) {
      state.cardIndex++;
      renderCard();
    }
  }

  function handleStartTrainingClick() {
    if (!state.cardsAllViewed) {
      showCardsToast("请先完成全部知识卡学习。");
      return;
    }
    startUnit1Training();
  }

  function startUnit1Training() {
    state.unit1RetryMode = false;
    state.unit1RetryIndices = [];
    state.unit1RetryPointer = 0;
    state.currentQuestionIndex = 0;
    state.unit1QuizProgressSaved = false;
    initUnit1AnswersArray();
    state.chapterXp = 0;
    renderUnit1Question();
    navigateTo("question");
  }

  function getQuestionTypeLabel(type) {
    const map = {
      单选: "单选题",
      多选: "多选题",
      判断: "判断题",
      填空: "填空题"
    };
    return map[type] || type;
  }

  function resetUnit1AnswerState() {
    state.selectedLetter = null;
    state.selectedLetters = [];
    state.fillAnswers = [];
  }

  function updateUnit1SubmitState() {
    if (state.unit1FeedbackVisible) {
      setUnit1SubmitButtonEnabled(false);
      return;
    }

    setUnit1SubmitButtonEnabled(true);
    setUnit1NextButtonEnabled(false);
  }

  function renderUnit1Question() {
    const question = getUnit1Question();
    if (!question) return;

    const sessionTotal = getUnit1SessionTotal();
    const sessionCurrent = getUnit1SessionCurrent();
    const saved = getUnit1SavedAnswer();

    elements.btnQuestionBack.dataset.action = "unit1-prev-question";
    elements.unitName.textContent = FirstUnit.getUnitTitle();
    applyQuestionTypeBadge(question.type);
    elements.unit1MultiHint.hidden = !FirstUnit.isMultiQuestion(question);
    elements.progressFill.style.width = ((sessionCurrent - 1) / sessionTotal) * 100 + "%";
    elements.progressText.textContent = sessionCurrent + " / " + sessionTotal;
    elements.questionText.textContent = question.text;
    elements.unit1QuestionNav.hidden = false;
    elements.btnSubmit.textContent = "提交答案";

    resetUnit1AnswerState();
    hideUnit1Feedback();
    elements.optionsList.innerHTML = "";
    elements.fillInputWrap.innerHTML = "";
    elements.fillInputWrap.hidden = true;
    elements.optionsList.hidden = false;

    if (FirstUnit.isFillQuestion(question)) {
      elements.optionsList.hidden = true;
      elements.fillInputWrap.hidden = false;
      const blankCount =
        question.blankCount || (question.acceptableAnswers || []).length || 1;

      for (let i = 0; i < blankCount; i++) {
        const group = document.createElement("div");
        group.className = "fill-input-group";

        const label = document.createElement("label");
        label.className = "fill-input-label";
        label.textContent = "填空 " + (i + 1);

        const input = document.createElement("input");
        input.type = "text";
        input.className = "fill-input";
        input.autocomplete = "off";
        input.dataset.blankIndex = String(i);
        input.addEventListener("input", function (e) {
          if (state.unit1FeedbackVisible) return;
          const idx = parseInt(e.target.dataset.blankIndex, 10);
          state.fillAnswers[idx] = e.target.value;
          updateUnit1SubmitState();
        });

        group.appendChild(label);
        group.appendChild(input);
        elements.fillInputWrap.appendChild(group);
        state.fillAnswers[i] = "";
      }
    } else {
      question.options.forEach(function (option) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "option-item";
        btn.dataset.letter = option.letter;
        btn.innerHTML =
          '<span class="option-letter">' +
          option.letter +
          '</span><span class="option-text">' +
          option.text +
          "</span>";
        btn.addEventListener("click", function () {
          if (state.unit1FeedbackVisible) return;
          selectUnit1Option(option.letter);
        });
        elements.optionsList.appendChild(btn);
      });
    }

    if (saved && saved.submitted) {
      restoreUnit1AnswerInputs(saved, question);
      showUnit1InlineFeedback(question, saved.correct, saved.userAnswer);
    } else {
      setUnit1InputsDisabled(false);
      updateUnit1SubmitState();
    }

    elements.btnUnit1PrevQ.disabled = state.unit1RetryMode
      ? state.unit1RetryPointer === 0
      : state.currentQuestionIndex === 0;
  }

  function selectUnit1Option(letter) {
    const question = getUnit1Question();
    if (!question || state.unit1FeedbackVisible) return;

    if (FirstUnit.isMultiQuestion(question)) {
      const index = state.selectedLetters.indexOf(letter);
      if (index === -1) {
        state.selectedLetters.push(letter);
      } else {
        state.selectedLetters.splice(index, 1);
      }
      state.selectedLetters.sort();

      const items = elements.optionsList.querySelectorAll(".option-item");
      items.forEach(function (item) {
        item.classList.toggle(
          "multi-selected",
          state.selectedLetters.indexOf(item.dataset.letter) !== -1
        );
      });
    } else {
      state.selectedLetter = letter;
      const items = elements.optionsList.querySelectorAll(".option-item");
      items.forEach(function (item) {
        item.classList.toggle("selected", item.dataset.letter === letter);
      });
    }

    updateUnit1SubmitState();
  }

  function collectUnit1UserAnswer(question) {
    if (FirstUnit.isFillQuestion(question)) {
      const userAnswer = state.fillAnswers.slice();
      if (
        !userAnswer.every(function (value) {
          return (value || "").trim();
        })
      ) {
        return null;
      }
      return userAnswer;
    }

    if (FirstUnit.isMultiQuestion(question)) {
      if (!state.selectedLetters.length) return null;
      return state.selectedLetters.join(",");
    }

    if (state.selectedLetter === null) return null;
    return state.selectedLetter;
  }

  function submitUnit1Answer() {
    if (state.unit1FeedbackVisible) return;

    const question = getUnit1Question();
    if (!question) return;

    const userAnswer = collectUnit1UserAnswer(question);
    if (userAnswer === null) return;

    const isCorrect = FirstUnit.checkAnswer(question, userAnswer);
    const actualIndex = getUnit1ActualIndex();

    state.unit1Answers[actualIndex] = {
      questionId: question.id,
      userAnswer: userAnswer,
      correct: isCorrect,
      submitted: true
    };

    showUnit1InlineFeedback(question, isCorrect, userAnswer);
  }

  function goUnit1NextQuestion() {
    if (
      !state.unit1FeedbackVisible ||
      elements.btnUnit1NextQ.classList.contains("is-disabled")
    ) {
      return;
    }

    if (isUnit1SessionLast()) {
      finishUnit1Quiz();
      return;
    }

    if (state.unit1RetryMode) {
      state.unit1RetryPointer++;
    } else {
      state.currentQuestionIndex++;
    }

    renderUnit1Question();
  }

  function goUnit1PrevQuestion() {
    if (state.unit1RetryMode) {
      if (state.unit1RetryPointer <= 0) return;
      state.unit1RetryPointer--;
    } else {
      if (state.currentQuestionIndex <= 0) return;
      state.currentQuestionIndex--;
    }

    renderUnit1Question();
  }

  function finishUnit1Quiz() {
    if (state.unit1RetryMode) {
      state.unit1RetryMode = false;
      state.unit1RetryIndices = [];
      state.unit1RetryPointer = 0;
    }

    const summary = FirstUnit.buildResultSummary(state.unit1Answers);
    state.unit1Summary = summary;

    if (!state.unit1QuizProgressSaved && !state.isReview) {
      const xpGain = summary.correctCount * FirstUnit.getScorePerQuestion();
      state.chapterXp = xpGain;
      state.totalXp += xpGain;
      persistXp();
      Progress.completeUnit(FIRST_UNIT_ID, summary.correctCount, summary.total);
      renderMapProgress();
      state.unit1QuizProgressSaved = true;
    }

    renderUnit1SummaryView(summary);
    navigateTo("unitSummary");
  }

  function renderUnit1SummaryView(summary) {
    elements.unitSummaryScore.textContent = String(summary.score);
    elements.unitSummaryCount.textContent =
      summary.correctCount + " / " + summary.total + " 题正确";
    elements.unitSummaryPass.textContent = summary.passLabel;
    elements.unitSummaryPass.className =
      "unit-summary-pass " +
      (summary.passed ? "unit-summary-pass--ok" : "unit-summary-pass--retry");

    elements.unitWrongList.innerHTML = "";

    if (summary.wrongList.length) {
      elements.unitWrongSection.hidden = false;
      summary.wrongList.forEach(function (item) {
        const block = document.createElement("div");
        block.className = "unit-wrong-item";

        const head = document.createElement("p");
        head.className = "unit-wrong-item-head";
        head.textContent = "第 " + item.number + " 题";

        const q = document.createElement("p");
        q.className = "unit-wrong-q";
        q.textContent = item.text;

        const userRow = document.createElement("p");
        userRow.className = "unit-wrong-row";
        userRow.innerHTML = "<strong>你的答案：</strong>" + item.userAnswer;

        const correctRow = document.createElement("p");
        correctRow.className = "unit-wrong-row";
        correctRow.innerHTML = "<strong>正确答案：</strong>" + item.correctAnswer;

        const exp = document.createElement("p");
        exp.className = "unit-wrong-exp";
        exp.textContent = "解析：" + item.explanation;

        block.appendChild(head);
        block.appendChild(q);
        block.appendChild(userRow);
        block.appendChild(correctRow);
        block.appendChild(exp);
        elements.unitWrongList.appendChild(block);
      });
    } else {
      elements.unitWrongSection.hidden = true;
    }

    if (summary.allCorrect) {
      elements.btnUnitRedo.hidden = true;
      elements.btnUnitTask.hidden = false;
    } else {
      elements.btnUnitRedo.hidden = false;
      elements.btnUnitTask.hidden = true;
    }
  }

  function startUnit1RetryWrong() {
    const summary = state.unit1Summary;
    if (!summary || !summary.wrongList.length) return;

    state.unit1RetryMode = true;
    state.unit1RetryIndices = summary.wrongList.map(function (item) {
      return item.index;
    });
    state.unit1RetryPointer = 0;
    state.unit1FeedbackVisible = false;

    state.unit1RetryIndices.forEach(function (index) {
      state.unit1Answers[index] = null;
    });

    renderUnit1Question();
    navigateTo("question");
  }

  function renderUnit1Task() {
    const task = FirstUnit.getTask();
    if (!task) return;

    elements.unitTaskTitle.textContent = FirstUnit.getTaskTitle();
    elements.unitTaskIntro.hidden = true;
    elements.unitTaskIntro.textContent = "";
    elements.unitTaskTip.hidden = true;
    elements.unitTaskTip.textContent = "";
    elements.unitTaskSteps.innerHTML = "";

    const body = FirstUnit.getTaskBody();
    if (body) {
      ContentFormat.renderTaskBody(elements.unitTaskSteps, body);
      return;
    }

    (task.steps || []).forEach(function (step, index) {
      const block = document.createElement("div");
      block.className = "unit-task-card";

      const num = document.createElement("p");
      num.className = "unit-task-card-num";
      num.textContent = "任务" + (index + 1);
      block.appendChild(num);

      const title = document.createElement("h4");
      title.className = "unit-task-card-title";
      title.textContent = step.title || "";
      block.appendChild(title);

      const content = document.createElement("p");
      content.className = "rich-text-p";
      content.textContent = step.content || "";
      block.appendChild(content);

      elements.unitTaskSteps.appendChild(block);
    });
  }

  function startChapter() {
    state.currentQuestionIndex = 0;
    state.selectedLetter = null;
    state.answers = [];
    state.chapterXp = 0;
    renderQuestion();
    navigateTo("question");
  }

  function renderQuestion() {
    if (state.unit1Mode) {
      renderUnit1Question();
      return;
    }

    const unit = getCurrentUnit();
    const question = getCurrentQuestion();
    if (!unit || !question) return;

    elements.btnQuestionBack.dataset.action = "go";
    elements.btnQuestionBack.dataset.target = "intro";
    elements.fillInputWrap.hidden = true;
    elements.optionsList.hidden = false;
    elements.unit1MultiHint.hidden = true;
    elements.unit1QuestionNav.hidden = true;
    elements.unit1Feedback.hidden = true;
    elements.btnSubmit.hidden = false;

    const total = unit.questions.length;
    const current = state.currentQuestionIndex + 1;
    const explore = isExploreQuestion(question);

    elements.unitName.textContent = unit.displayName;
    elements.questionType.className = "question-label";
    elements.questionType.textContent = question.type || "单选题";
    elements.progressFill.style.width = ((current - 1) / total) * 100 + "%";
    elements.progressText.textContent = current + " / " + total;
    elements.questionText.textContent = question.text;

    state.selectedLetter = null;
    elements.optionsList.innerHTML = "";

    question.options.forEach(function (option) {
      const btn = document.createElement("button");
      btn.className = "option-item";
      btn.dataset.letter = option.letter;
      btn.innerHTML =
        '<span class="option-letter">' +
        option.letter +
        '</span><span class="option-text">' +
        option.text +
        "</span>";
      btn.addEventListener("click", function () {
        selectOption(option.letter);
      });
      elements.optionsList.appendChild(btn);
    });

    if (explore) {
      elements.btnSubmit.textContent = "继续探索";
      elements.btnSubmit.disabled = false;
      return;
    }

    elements.btnSubmit.textContent = "提交答案";
    elements.btnSubmit.disabled = state.selectedLetter === null;
  }

  function selectOption(letter) {
    state.selectedLetter = letter;
    const items = elements.optionsList.querySelectorAll(".option-item");
    items.forEach(function (item) {
      item.classList.toggle("selected", item.dataset.letter === letter);
    });
    elements.btnSubmit.disabled = false;
  }

  function isAnswerCorrect(question, selectedLetter) {
    const correct = normalizeAnswerLetters(question.correctAnswer);
    const selected = normalizeAnswerLetters(selectedLetter);

    if (!correct) {
      return false;
    }

    return selected === correct;
  }

  function getCorrectAnswerText(question) {
    const correctRaw = (question.correctAnswer || "").trim();

    if (!correctRaw || correctRaw === "无" || correctRaw === "开放") {
      return "本题无标准答案";
    }

    const letters = correctRaw
      .toUpperCase()
      .replace(/[^A-F]/g, "")
      .split("")
      .filter(Boolean);

    if (!letters.length) {
      return correctRaw;
    }

    const parts = letters.map(function (letter) {
      const matched = question.options.find(function (option) {
        return option.letter === letter;
      });
      return matched ? letter + ". " + matched.text : letter;
    });

    return parts.join("；");
  }

  function getScoredAnswers() {
    return state.answers.filter(function (answer) {
      return answer.scored;
    });
  }

  function handleQuestionSubmit() {
    if (state.unit1Mode) {
      submitUnit1Answer();
      return;
    }

    const question = getCurrentQuestion();
    if (!question) return;

    if (isExploreQuestion(question)) {
      continueExplore(question);
      return;
    }

    if (state.selectedLetter === null) return;
    submitAnswer();
  }

  function continueExplore(question) {
    state.answers.push({
      questionId: question.id,
      selected: null,
      correct: null,
      scored: false
    });

    const explanation = (question.explanation || "").trim();
    if (explanation) {
      showExploreResult(question);
    } else {
      advanceQuestion();
    }
  }

  function showExploreResult(question) {
    const unit = getCurrentUnit();

    elements.resultIcon.textContent = "✨";
    elements.resultTitle.textContent = "继续探索";
    elements.resultTitle.className = "result-title";
    elements.resultMessage.textContent = "";
    elements.resultMessage.style.display = "none";
    elements.resultCorrectAnswer.style.display = "none";
    elements.resultXp.style.display = "none";
    elements.explanationText.textContent = question.explanation;

    const isLast =
      unit && state.currentQuestionIndex >= unit.questions.length - 1;
    elements.btnNext.textContent = isLast ? "查看成绩" : "下一题";

    navigateTo("result");
  }

  function submitAnswer() {
    if (state.selectedLetter === null) return;

    const question = getCurrentQuestion();
    if (!question) return;

    const isCorrect = isAnswerCorrect(question, state.selectedLetter);

    state.answers.push({
      questionId: question.id,
      selected: state.selectedLetter,
      correct: isCorrect,
      scored: true
    });

    if (isCorrect && !state.isReview) {
      state.chapterXp += XP_PER_QUESTION;
      state.totalXp += XP_PER_QUESTION;
      persistXp();
    }

    showResult(isCorrect, question);
  }

  function showResult(isCorrect, question) {
    const unit = getCurrentUnit();
    const feedback = isCorrect ? DEFAULT_FEEDBACK.correct : DEFAULT_FEEDBACK.wrong;
    const customMessage = isCorrect ? question.feedbackCorrect : question.feedbackWrong;

    elements.resultIcon.textContent = feedback.icon;
    elements.resultTitle.textContent = feedback.title;
    elements.resultTitle.className = "result-title " + (isCorrect ? "correct" : "wrong");
    elements.resultMessage.textContent = customMessage || feedback.message;
    elements.resultMessage.style.display = "";
    elements.resultCorrectAnswer.textContent = "正确答案：" + getCorrectAnswerText(question);
    elements.resultCorrectAnswer.style.display = "";

    if (isCorrect && !state.isReview) {
      elements.resultXp.textContent = "+" + XP_PER_QUESTION + " XP";
      elements.resultXp.style.display = "inline-block";
    } else {
      elements.resultXp.style.display = "none";
    }

    elements.explanationText.textContent = question.explanation || "暂无解析";

    const isLast =
      unit && state.currentQuestionIndex >= unit.questions.length - 1;
    elements.btnNext.textContent = isLast ? "查看成绩" : "下一题";

    updateXpDisplay();
    navigateTo("result");
  }

  function advanceQuestion() {
    const unit = getCurrentUnit();
    if (!unit) return;

    const isLast = state.currentQuestionIndex >= unit.questions.length - 1;

    if (isLast) {
      showComplete();
    } else {
      state.currentQuestionIndex++;
      renderQuestion();
      navigateTo("question");
    }
  }

  function nextStep() {
    advanceQuestion();
  }

  function showComplete() {
    const unit = getCurrentUnit();
    if (!unit) return;

    const scoredAnswers = getScoredAnswers();
    const correctCount = scoredAnswers.filter(function (answer) {
      return answer.correct;
    }).length;
    const scoredTotal = scoredAnswers.length;
    const accuracyPercent =
      scoredTotal > 0 ? Math.round((correctCount / scoredTotal) * 100) : 0;

    elements.completeUnitName.textContent =
      "你已成功通关「" + unit.displayName + "」";
    elements.correctCount.textContent = correctCount + " / " + scoredTotal;
    elements.totalCount.textContent = String(scoredTotal);
    elements.earnedXp.textContent = String(state.chapterXp);
    elements.accuracy.textContent = accuracyPercent + "%";

    if (!state.isReview) {
      Progress.completeUnit(state.currentUnitId, correctCount, scoredTotal);
      renderMapProgress();
    }

    if (state.currentUnitId === AWAKENING_UNIT_ID && !state.isReview) {
      showAwakeningPage();
      navigateTo("awakening");
      return;
    }

    const nextUnitId = state.currentUnitId + 1;
    if (
      !state.isReview &&
      nextUnitId <= UNIT_META.length &&
      Progress.isUnitCompleted(state.currentUnitId)
    ) {
      elements.btnNextUnit.style.display = "inline-flex";
      elements.btnNextUnit.dataset.nextUnit = String(nextUnitId);
    } else {
      elements.btnNextUnit.style.display = "none";
    }

    navigateTo("complete");
  }

  function continueNextUnit() {
    const nextUnitId = parseInt(elements.btnNextUnit.dataset.nextUnit, 10);
    if (!nextUnitId) return;
    enterUnit(nextUnitId, false);
  }

  function showAwakeningPage() {
    elements.awakeningNickname.value = "";
    elements.awakeningReason.value = "";
    elements.awakeningMessageWrap.hidden = true;
    elements.awakeningSurveyWrap.hidden = true;
    elements.awakeningMessageText.textContent = "";
  }

  function generateAwakeningMessage() {
    const nickname = elements.awakeningNickname.value.trim() || "觉醒者";
    const reason = elements.awakeningReason.value.trim() || "探索 AI 的未来";

    const message =
      "你好，" +
      nickname +
      "。\n\n我知道你是因为「" +
      reason +
      "」来到 AI宇宙。\n\n" +
      "这不是一次普通的学习，\n" +
      "而是一场面向未来的探索。\n\n" +
      "AI时代已经到来，\n" +
      "但真正重要的不是被 AI 替代，\n" +
      "而是学会用 AI 放大自己的判断、创造力和行动力。\n\n" +
      "愿你在接下来的探索中，\n" +
      "继续保持好奇，\n" +
      "继续提出问题，\n" +
      "继续靠近那个更强大的自己。\n\n" +
      "欢迎成为 AI宇宙第一批觉醒者。";

    elements.awakeningMessageText.textContent = message;
    elements.awakeningMessageWrap.hidden = false;
    elements.awakeningSurveyWrap.hidden = false;
    elements.awakeningMessageWrap.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function syncNodeDecorations(btn, nodeState) {
    let tag = btn.querySelector(".map-node-tag");
    let check = btn.querySelector(".map-node-check");
    let lock = btn.querySelector(".map-node-lock");
    const circle = btn.querySelector(".map-node-circle");

    if (nodeState === "active") {
      if (!tag) {
        tag = document.createElement("span");
        tag.className = "map-node-tag";
        tag.textContent = "当前";
        btn.insertBefore(tag, btn.firstChild);
      }
      tag.style.display = "";
      if (check) check.style.display = "none";
      if (lock) lock.style.display = "none";
    } else if (nodeState === "completed") {
      if (tag) tag.style.display = "none";
      if (!check && circle) {
        check = document.createElement("span");
        check.className = "map-node-check";
        check.setAttribute("aria-hidden", "true");
        check.textContent = "✓";
        circle.appendChild(check);
      }
      if (check) check.style.display = "";
      if (lock) lock.style.display = "none";
    } else {
      if (tag) tag.style.display = "none";
      if (check) check.style.display = "none";
      if (!lock && circle) {
        lock = document.createElement("span");
        lock.className = "map-node-lock";
        lock.setAttribute("aria-hidden", "true");
        lock.textContent = "🔒";
        circle.appendChild(lock);
      }
      if (lock) lock.style.display = "";
    }
  }

  function renderMapProgress() {
    document.querySelectorAll("#screen-map [data-map-node]").forEach(function (btn) {
      const unitId = parseInt(btn.dataset.mapNode, 10);
      let nodeState = Progress.getUnitState(unitId);

      if (unitId > MAX_OPEN_UNIT_ID) {
        nodeState = "locked";
      }

      btn.classList.remove("map-node--completed", "map-node--active", "map-node--locked");
      btn.classList.add("map-node--" + nodeState);
      btn.dataset.mapState = nodeState;
      syncNodeDecorations(btn, nodeState);
    });
  }

  function showMapToast(message) {
    const toast = document.getElementById("map-toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("visible");
    clearTimeout(showMapToast._timer);
    showMapToast._timer = setTimeout(function () {
      toast.classList.remove("visible");
    }, 2200);
  }

  function handleMapNodeClick(node) {
    const unitId = parseInt(node.dataset.mapNode, 10);

    if (unitId > MAX_OPEN_UNIT_ID) {
      showMapToast("该单元尚未开放");
      return;
    }

    if (!Progress.isUnitAccessible(unitId)) {
      showMapToast("先完成前面的单元哦");
      return;
    }

    enterUnit(unitId, Progress.isUnitCompleted(unitId));
  }

  function handleAction(action, target) {
    switch (action) {
      case "go":
        navigateTo(target);
        break;
      case "start-chapter":
        startChapter();
        break;
      case "enter-current-unit": {
        const unitToEnter = Math.min(Progress.data.activeUnitId, MAX_OPEN_UNIT_ID);
        enterUnit(unitToEnter, Progress.isUnitCompleted(unitToEnter));
        break;
      }
      case "unit1-back-map":
        state.unit1Mode = false;
        navigateTo("map");
        break;
      case "unit1-prev-question":
        goUnit1PrevQuestion();
        break;
      case "go-unit-summary":
        if (state.unit1Summary) {
          renderUnit1SummaryView(state.unit1Summary);
        }
        navigateTo("unitSummary");
        break;
    }
  }

  document.addEventListener("click", function (e) {
    const mapNode = e.target.closest("[data-map-node]");
    if (mapNode) {
      handleMapNodeClick(mapNode);
      return;
    }

    const actionEl = e.target.closest("[data-action]");
    if (actionEl) {
      handleAction(actionEl.dataset.action, actionEl.dataset.target);
      return;
    }
  });

  elements.btnSubmit.addEventListener("click", handleQuestionSubmit);
  elements.btnNext.addEventListener("click", nextStep);
  elements.btnNextUnit.addEventListener("click", continueNextUnit);
  elements.btnGenerateAwakening.addEventListener("click", generateAwakeningMessage);
  elements.btnCardPrev.addEventListener("click", goToPrevCard);
  elements.btnCardNext.addEventListener("click", goToNextCard);
  elements.btnStartTraining.addEventListener("click", handleStartTrainingClick);
  elements.btnUnit1PrevQ.addEventListener("click", goUnit1PrevQuestion);
  elements.btnUnit1NextQ.addEventListener("click", goUnit1NextQuestion);
  elements.btnUnitRedo.addEventListener("click", startUnit1RetryWrong);
  elements.btnUnitTask.addEventListener("click", function () {
    if (!state.unit1Summary || !state.unit1Summary.allCorrect) {
      return;
    }
    renderUnit1Task();
    navigateTo("unitTask");
  });

  if (elements.btnSurvey) {
    elements.btnSurvey.href = AWAKENING_SURVEY_URL;
  }

  QuestionBank.load()
    .then(function (info) {
      Progress.load();
      if (DEV_UNLOCK_ALL) {
        Progress.unlockAllUnits();
      }
      state.totalXp = Progress.data.totalXp;
      updateXpDisplay();
      renderMapProgress();
      console.log(
        "题库加载成功：",
        info.totalQuestions,
        "题，",
        info.unitCount,
        "个单元"
      );
      if (info.validation) {
        console.log("CSV 校验报告：", info.validation);
      }
    })
    .catch(function (err) {
      console.error(err);
      alert("题库加载失败，请通过 HTTP 服务器访问页面后重试。");
    });
})();

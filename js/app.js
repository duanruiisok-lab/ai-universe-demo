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
    isReview: false
  };

  const screens = {
    home: document.getElementById("screen-home"),
    map: document.getElementById("screen-map"),
    intro: document.getElementById("screen-intro"),
    question: document.getElementById("screen-question"),
    result: document.getElementById("screen-result"),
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
    awakeningNickname: document.getElementById("awakening-nickname"),
    awakeningReason: document.getElementById("awakening-reason"),
    btnGenerateAwakening: document.getElementById("btn-generate-awakening"),
    awakeningMessageWrap: document.getElementById("awakening-message-wrap"),
    awakeningMessageText: document.getElementById("awakening-message-text"),
    awakeningSurveyWrap: document.getElementById("awakening-survey-wrap"),
    btnSurvey: document.getElementById("btn-survey")
  };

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
    updateIntro();
    navigateTo("intro");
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
    const unit = getCurrentUnit();
    const question = getCurrentQuestion();
    if (!unit || !question) return;

    const total = unit.questions.length;
    const current = state.currentQuestionIndex + 1;
    const explore = isExploreQuestion(question);

    elements.unitName.textContent = unit.displayName;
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
      const nodeState = Progress.getUnitState(unitId);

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
      case "enter-current-unit":
        enterUnit(Progress.data.activeUnitId, false);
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
      alert("题库加载失败，请通过 localhost 打开页面后重试。");
    });
})();

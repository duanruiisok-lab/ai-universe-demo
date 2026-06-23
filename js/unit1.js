const FirstUnit = (function () {
  "use strict";

  let cardsData = null;
  let questionsData = null;
  let taskData = null;

  function fetchJson(path) {
    return fetch(path, { cache: "no-store" }).then(function (response) {
      if (!response.ok) {
        throw new Error("无法加载文件：" + path);
      }
      return response.json();
    });
  }

  function validateCardsData() {
    if (!cardsData || !Array.isArray(cardsData.cards) || cardsData.cards.length === 0) {
      throw new Error("知识卡 JSON 无效或为空：" + FIRST_UNIT_CARDS_PATH);
    }
  }

  function load() {
    return Promise.all([
      fetchJson(FIRST_UNIT_CARDS_PATH),
      fetchJson(FIRST_UNIT_QUESTIONS_PATH),
      fetchJson(FIRST_UNIT_TASK_PATH)
    ]).then(function (results) {
      cardsData = results[0];
      questionsData = results[1];
      taskData = results[2];
      validateCardsData();
      validateTaskData();
    });
  }

  function validateTaskData() {
    if (!taskData) {
      throw new Error("实践作业 JSON 无效：" + FIRST_UNIT_TASK_PATH);
    }
    if (taskData.body && String(taskData.body).trim()) {
      return;
    }
    if (Array.isArray(taskData.steps) && taskData.steps.length) {
      return;
    }
    throw new Error("实践作业 JSON 缺少 body 或 steps：" + FIRST_UNIT_TASK_PATH);
  }

  function getTaskBody() {
    if (!taskData || !taskData.body) {
      return "";
    }
    return String(taskData.body);
  }

  function getTaskTitle() {
    return taskData && taskData.title ? taskData.title : "";
  }

  function getCards() {
    if (!cardsData || !cardsData.cards) {
      return [];
    }
    return cardsData.cards.slice();
  }

  function getCardsUnitTitle() {
    return cardsData ? cardsData.unitTitle || "" : "";
  }

  function getCardsChapter() {
    return cardsData ? cardsData.chapter || "" : "";
  }

  function getUnitTitle() {
    return (questionsData && questionsData.unitTitle) || "什么是大模型";
  }

  function getChapter() {
    return (questionsData && questionsData.chapter) || "AI基础认知";
  }

  function getQuestions() {
    return questionsData && questionsData.questions
      ? questionsData.questions.slice()
      : [];
  }

  function getTask() {
    return taskData;
  }

  function getScorePerQuestion() {
    return (questionsData && questionsData.scorePerQuestion) || 10;
  }

  function getPassScore() {
    return (questionsData && questionsData.passScore) || FIRST_UNIT_PASS_SCORE;
  }

  function normalizeLetters(value) {
    return (value || "")
      .toUpperCase()
      .replace(/[^A-F]/g, "")
      .split("")
      .filter(Boolean)
      .sort()
      .join("");
  }

  function normalizeText(value) {
    return (value || "").trim().replace(/\s+/g, "");
  }

  function isChoiceQuestion(question) {
    return (
      question.type === "单选" ||
      question.type === "多选" ||
      question.type === "判断"
    );
  }

  function isFillQuestion(question) {
    return question.type === "填空";
  }

  function isMultiQuestion(question) {
    return question.type === "多选";
  }

  function checkAnswer(question, userAnswer) {
    if (isFillQuestion(question)) {
      const answers = Array.isArray(userAnswer) ? userAnswer : [userAnswer];
      const acceptable = question.acceptableAnswers || [];

      if (!acceptable.length) {
        return false;
      }

      for (let i = 0; i < acceptable.length; i++) {
        const userText = normalizeText(answers[i] || "");
        const allowed = acceptable[i] || [];
        const matched = allowed.some(function (item) {
          return normalizeText(item) === userText;
        });
        if (!matched) {
          return false;
        }
      }
      return true;
    }

    return normalizeLetters(userAnswer) === normalizeLetters(question.correctAnswer);
  }

  function formatChoiceAnswer(question, lettersValue) {
    const letters = normalizeLetters(lettersValue).split("").filter(Boolean);
    if (!letters.length) {
      return "未作答";
    }

    return letters
      .map(function (letter) {
        const matched = (question.options || []).find(function (option) {
          return option.letter === letter;
        });
        return matched ? letter + ". " + matched.text : letter;
      })
      .join("；");
  }

  function formatCorrectAnswer(question) {
    if (isFillQuestion(question)) {
      if (question.correctAnswer) {
        return question.correctAnswer.replace(/;/g, "；");
      }
      const acceptable = question.acceptableAnswers || [];
      return acceptable
        .map(function (items) {
          return items.join(" / ");
        })
        .join("；");
    }

    return formatChoiceAnswer(question, question.correctAnswer);
  }

  function formatUserAnswer(question, userAnswer) {
    if (isFillQuestion(question)) {
      const answers = Array.isArray(userAnswer) ? userAnswer : [userAnswer];
      const cleaned = answers.map(function (item) {
        return (item || "").trim();
      });
      if (!cleaned.some(Boolean)) {
        return "未作答";
      }
      return cleaned.join("；");
    }

    return formatChoiceAnswer(question, userAnswer);
  }

  function buildResultSummary(answers) {
    const questions = getQuestions();
    const scorePerQuestion = getScorePerQuestion();
    const passScore = getPassScore();
    const total = questions.length;
    let correctCount = 0;
    let score = 0;
    const wrongList = [];

    questions.forEach(function (question, index) {
      const record = answers[index];
      const isCorrect = record ? record.correct : false;

      if (isCorrect) {
        correctCount++;
        score += scorePerQuestion;
      } else {
        wrongList.push({
          index: index,
          questionId: question.id,
          number: question.number,
          text: question.text,
          userAnswer: formatUserAnswer(question, record ? record.userAnswer : null),
          correctAnswer: formatCorrectAnswer(question),
          explanation: question.explanation || "暂无解析"
        });
      }
    });

    return {
      score: score,
      correctCount: correctCount,
      total: total,
      passed: score >= passScore,
      allCorrect: correctCount === total,
      passLabel: score >= passScore ? "合格" : "建议复习",
      wrongList: wrongList
    };
  }

  return {
    load: load,
    getCards: getCards,
    getCardsUnitTitle: getCardsUnitTitle,
    getCardsChapter: getCardsChapter,
    getUnitTitle: getUnitTitle,
    getChapter: getChapter,
    getQuestions: getQuestions,
    getTask: getTask,
    getTaskBody: getTaskBody,
    getTaskTitle: getTaskTitle,
    getScorePerQuestion: getScorePerQuestion,
    getPassScore: getPassScore,
    isChoiceQuestion: isChoiceQuestion,
    isFillQuestion: isFillQuestion,
    isMultiQuestion: isMultiQuestion,
    checkAnswer: checkAnswer,
    formatCorrectAnswer: formatCorrectAnswer,
    formatUserAnswer: formatUserAnswer,
    buildResultSummary: buildResultSummary
  };
})();

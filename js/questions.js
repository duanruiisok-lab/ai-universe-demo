const QuestionBank = (function () {
  "use strict";

  const units = [];
  let loaded = false;

  function validateRows(rawRecords) {
    const report = {
      columnMismatch: [],
      standardWithoutOptions: [],
      correctAnswerMissingOption: [],
      fieldRisk: []
    };

    rawRecords.forEach(function (record) {
      const unit = record["单元"] || "";
      const number = record["题号"] || "";
      const id = record.ID || "";
      const label = unit + " 第" + number + "题 (ID=" + id + ")";

      if (record.__columnMismatch) {
        report.columnMismatch.push(
          label + " 字段数=" + record.__columnCount + "，期望=21"
        );
      }

      const options = buildOptionsFromRow(record);
      const isStandard = (record["是否标准答案"] || "").trim() === "是";
      const correct = (record["正确答案"] || "").trim();

      if (isStandard && options.length === 0) {
        report.standardWithoutOptions.push(
          label + " 题型=" + (record["题型"] || "") + " 正确答案=" + correct
        );
      }

      if (correct && correct !== "无" && correct !== "开放") {
        const letters = correct.toUpperCase().replace(/[^A-F]/g, "");
        for (let i = 0; i < letters.length; i++) {
          const letter = letters.charAt(i);
          const key = "选项" + letter;
          if (!(record[key] || "").trim()) {
            report.correctAnswerMissingOption.push(
              label + " 正确答案=" + correct + " 缺失选项" + letter
            );
          }
        }
      }

      const textFields = [
        record["题目内容"],
        record["解析"],
        record["选项A"],
        record["选项B"],
        record["选项C"],
        record["选项D"],
        record["选项E"],
        record["选项F"]
      ];

      textFields.forEach(function (value, index) {
        if (!value) return;
        if (/[,\n\r"]/.test(value) && record.__columnMismatch) {
          report.fieldRisk.push(label + " 疑似字段错位，含特殊字符");
        }
      });
    });

    return report;
  }

  function buildOptionsFromRow(row) {
    const options = [];

    OPTION_KEYS.forEach(function (key, index) {
      const text = (row[key] || "").trim();
      if (text) {
        options.push({
          letter: OPTION_LETTERS[index],
          text: text
        });
      }
    });

    return options;
  }

  function buildQuestion(row) {
    const options = buildOptionsFromRow(row);

    return {
      id: row.ID,
      number: parseInt(row["题号"], 10) || 0,
      type: row["题型"] || "单选题",
      difficulty: row["难度"] || "",
      text: row["题目内容"] || "",
      options: options,
      correctAnswer: (row["正确答案"] || "").trim(),
      isStandard: (row["是否标准答案"] || "").trim() === "是",
      explanation: row["解析"] || "",
      feedbackCorrect: row["答对反馈"] || "",
      feedbackWrong: row["答错反馈"] || ""
    };
  }

  function load() {
    return fetch(CSV_PATH)
      .then(function (response) {
        if (!response.ok) {
          throw new Error("无法加载题库文件");
        }
        return response.text();
      })
      .then(function (text) {
        const rawRecords = CsvParser.parse(text);
        const validation = validateRows(rawRecords);
        const rows = rawRecords.map(function (record) {
          const row = Object.assign({}, record);
          delete row.__rowIndex;
          delete row.__columnCount;
          delete row.__columnMismatch;
          return row;
        });
        const unitMap = {};
        const unitOrder = [];

        rows.forEach(function (row) {
          const key = row["单元"];
          if (!key) return;

          if (!unitMap[key]) {
            unitMap[key] = [];
            unitOrder.push(key);
          }
          unitMap[key].push(buildQuestion(row));
        });

        units.length = 0;

        UNIT_META.forEach(function (meta) {
          const questions = (unitMap[meta.csvKey] || []).slice().sort(function (a, b) {
            return a.number - b.number;
          });

          units.push({
            id: meta.id,
            csvKey: meta.csvKey,
            displayName: meta.displayName,
            planet: rows[0] ? rows[0]["星球"] : "AI觉醒星",
            questions: questions
          });
        });

        loaded = true;
        return {
          totalQuestions: rows.length,
          unitCount: units.length,
          validation: validation
        };
      });
  }

  function getUnit(unitId) {
    return units.find(function (unit) {
      return unit.id === unitId;
    });
  }

  function getAllUnits() {
    return units.slice();
  }

  function isLoaded() {
    return loaded;
  }

  return {
    load: load,
    getUnit: getUnit,
    getAllUnits: getAllUnits,
    isLoaded: isLoaded
  };
})();

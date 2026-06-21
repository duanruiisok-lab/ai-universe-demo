const CsvParser = (function () {
  "use strict";

  function normalizeText(text) {
    return text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  }

  function parseRows(text) {
    const normalized = normalizeText(text);
    const rows = [];
    let row = [];
    let field = "";
    let inQuotes = false;

    for (let i = 0; i < normalized.length; i++) {
      const ch = normalized[i];

      if (inQuotes) {
        if (ch === '"') {
          if (normalized[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
        continue;
      }

      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(field);
        field = "";
      } else if (ch === "\n") {
        row.push(field);
        if (row.length > 1 || row[0] !== "") {
          rows.push(row);
        }
        row = [];
        field = "";
      } else {
        field += ch;
      }
    }

    if (inQuotes) {
      throw new Error("CSV 格式错误：存在未闭合的双引号");
    }

    if (field.length > 0 || row.length > 0) {
      row.push(field);
      if (row.length > 1 || row[0] !== "") {
        rows.push(row);
      }
    }

    return rows;
  }

  function parse(text) {
    const matrix = parseRows(text);
    if (!matrix.length) {
      return [];
    }

    const headers = matrix[0].map(function (header) {
      return header.trim();
    });
    const headerCount = headers.length;
    const records = [];

    for (let i = 1; i < matrix.length; i++) {
      const cells = matrix[i];
      const record = {};

      headers.forEach(function (header, index) {
        record[header] = (cells[index] || "").trim();
      });

      record.__rowIndex = i + 1;
      record.__columnCount = cells.length;
      record.__columnMismatch = cells.length !== headerCount;
      records.push(record);
    }

    return records;
  }

  return {
    parse: parse
  };
})();

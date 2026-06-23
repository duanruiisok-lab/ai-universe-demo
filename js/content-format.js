const ContentFormat = (function () {
  "use strict";

  function clearContainer(container) {
    container.innerHTML = "";
  }

  function appendParagraph(container, text) {
    if (!text || !text.trim()) return;
    const p = document.createElement("p");
    p.className = "rich-text-p";
    p.textContent = text.trim();
    container.appendChild(p);
  }

  function appendFieldLabel(container, text) {
    const label = document.createElement("p");
    label.className = "unit-task-field-label";
    label.textContent = text;
    container.appendChild(label);
  }

  function appendBulletList(container, items) {
    if (!items.length) return;
    const ul = document.createElement("ul");
    ul.className = "rich-text-list";
    items.forEach(function (item) {
      const li = document.createElement("li");
      li.textContent = item;
      ul.appendChild(li);
    });
    container.appendChild(ul);
  }

  function appendOrderedList(container, items) {
    if (!items.length) return;
    const ol = document.createElement("ol");
    ol.className = "rich-text-list rich-text-list--ordered";
    items.forEach(function (item) {
      const li = document.createElement("li");
      li.textContent = item;
      ol.appendChild(li);
    });
    container.appendChild(ol);
  }

  function splitSentences(text) {
    const parts = text
      .split(/(?<=。)/)
      .map(function (part) {
        return part.trim();
      })
      .filter(Boolean);
    return parts.length ? parts : [text.trim()];
  }

  function renderNumberedInlineBlock(container, text) {
    const introMatch = text.match(/^(.+?：)/);
    let rest = text;

    if (introMatch) {
      appendParagraph(container, introMatch[1]);
      rest = text.slice(introMatch[0].length);
    }

    const items = rest.match(/\d+\.\s[^。]+。?/g) || [];
    if (items.length) {
      appendOrderedList(
        container,
        items.map(function (item) {
          return item.replace(/^\d+\.\s/, "").replace(/。$/, "");
        })
      );
      return true;
    }

    return false;
  }

  function renderExampleListSegment(container, segment) {
    const exampleIndex = segment.indexOf("例如：");
    if (exampleIndex === -1) {
      splitSentences(segment).forEach(function (sentence) {
        appendParagraph(container, sentence);
      });
      return;
    }

    const before = segment.slice(0, exampleIndex).trim();
    const after = segment.slice(exampleIndex + 3).trim();

    if (before) {
      appendParagraph(container, before + (before.endsWith("。") ? "" : "。"));
    }

    const label = document.createElement("p");
    label.className = "rich-text-label";
    label.textContent = "例如：";
    container.appendChild(label);

    const listPartMatch = after.match(/^(.+?)([。！？])([\s\S]*)$/);
    if (listPartMatch && listPartMatch[1].indexOf("、") !== -1) {
      appendBulletList(
        container,
        listPartMatch[1].split("、").map(function (item) {
          return item.trim();
        })
      );
      const tail = (listPartMatch[2] + listPartMatch[3]).trim();
      if (tail) {
        splitSentences(tail).forEach(function (sentence) {
          appendParagraph(container, sentence);
        });
      }
      return;
    }

    splitSentences("例如：" + after).forEach(function (sentence) {
      appendParagraph(container, sentence);
    });
  }

  function renderCardBody(container, text) {
    clearContainer(container);
    if (!text) return;

    if (renderNumberedInlineBlock(container, text)) {
      return;
    }

    if (text.indexOf("例如：") !== -1 && text.indexOf("、") !== -1) {
      renderExampleListSegment(container, text);
      return;
    }

    splitSentences(text).forEach(function (sentence) {
      appendParagraph(container, sentence);
    });
  }

  function isShortLine(line) {
    return line.length <= 24 && !/[。！？；]/.test(line);
  }

  function parseTaskBlocks(body) {
    const lines = body
      .split(/\r?\n/)
      .map(function (line) {
        return line.trim();
      })
      .filter(Boolean);

    const blocks = [];
    let current = null;

    function pushCurrent() {
      if (current) {
        blocks.push(current);
        current = null;
      }
    }

    lines.forEach(function (line) {
      if (/^问题\d+：$/.test(line)) {
        if (current) {
          current.items.push(line);
        }
        return;
      }

      if (line.endsWith("：") && line.length <= 24) {
        pushCurrent();
        current = {
          title: line.replace(/：$/, ""),
          items: [],
          paragraphs: []
        };
        return;
      }

      if (!current) {
        current = {
          title: line,
          items: [],
          paragraphs: []
        };
        return;
      }

      const lastItem = current.items[current.items.length - 1];
      if (lastItem && /^问题\d+：$/.test(lastItem)) {
        current.items[current.items.length - 1] = lastItem + " " + line;
        return;
      }

      if (isShortLine(line)) {
        current.items.push(line);
        return;
      }

      current.paragraphs.push(line);
    });

    pushCurrent();
    return blocks;
  }

  function createTaskCard(index, block) {
    const card = document.createElement("div");
    card.className = "unit-task-card";

    const num = document.createElement("p");
    num.className = "unit-task-card-num";
    num.textContent = "任务" + (index + 1);
    card.appendChild(num);

    if (block.title) {
      const title = document.createElement("h4");
      title.className = "unit-task-card-title";
      title.textContent = block.title;
      card.appendChild(title);
    }

    if (block.items.length) {
      appendFieldLabel(card, "要求：");
      appendBulletList(card, block.items);
    }

    block.paragraphs.forEach(function (paragraph) {
      appendParagraph(card, paragraph);
    });

    return card;
  }

  function renderTaskBody(container, body) {
    clearContainer(container);
    if (!body) return;

    const blocks = parseTaskBlocks(body);
    blocks.forEach(function (block, index) {
      container.appendChild(createTaskCard(index, block));
    });
  }

  return {
    renderCardBody: renderCardBody,
    renderTaskBody: renderTaskBody
  };
})();

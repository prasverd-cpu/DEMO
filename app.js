(function () {
  "use strict";

  const engine = new window.CalculatorEngine();
  const history = [];

  const mainDisplay = document.getElementById("main-display");
  const expressionDisplay = document.getElementById("expression-display");
  const keypad = document.querySelector(".keypad");
  const operatorKeys = document.querySelectorAll(".key-op");

  const themeToggle = document.getElementById("theme-toggle");
  const historyToggle = document.getElementById("history-toggle");
  const historyPanel = document.getElementById("history-panel");
  const historyList = document.getElementById("history-list");
  const historyEmpty = document.getElementById("history-empty");
  const clearHistoryBtn = document.getElementById("clear-history");

  function render() {
    const state = engine.getDisplayState();
    expressionDisplay.textContent = state.expression;
    mainDisplay.textContent = state.main;

    mainDisplay.classList.toggle("is-error", state.isError);
    mainDisplay.classList.toggle(
      "is-compact",
      !state.isError && state.main.length > 10
    );

    operatorKeys.forEach((btn) => {
      btn.classList.toggle(
        "is-active",
        btn.dataset.operator === state.activeOperator
      );
    });
  }

  function renderHistory() {
    historyList.innerHTML = "";
    historyEmpty.hidden = history.length > 0;

    history.forEach((entry) => {
      const li = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "history-item";
      button.innerHTML = "";

      const exprSpan = document.createElement("span");
      exprSpan.className = "history-expr";
      exprSpan.textContent = `${entry.expression} =`;

      const resSpan = document.createElement("span");
      resSpan.className = "history-res";
      resSpan.textContent = entry.formattedResult;

      button.appendChild(exprSpan);
      button.appendChild(resSpan);

      button.addEventListener("click", () => {
        engine.loadValue(entry.rawResult);
        toggleHistory(false);
        render();
      });

      li.appendChild(button);
      historyList.appendChild(li);
    });
  }

  function addHistory(entry) {
    if (!entry) return;
    history.unshift(entry);
    if (history.length > 30) {
      history.pop();
    }
    renderHistory();
  }

  function handleAction(action) {
    switch (action) {
      case "clear":
        engine.reset();
        break;
      case "backspace":
        engine.backspace();
        break;
      case "percent":
        engine.percent();
        break;
      case "negate":
        engine.negate();
        break;
      case "decimal":
        engine.inputDecimal();
        break;
      case "equals": {
        const entry = engine.equals();
        addHistory(entry);
        break;
      }
      default:
        break;
    }
    render();
  }

  keypad.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;

    if (button.dataset.digit !== undefined) {
      engine.inputDigit(button.dataset.digit);
      render();
    } else if (button.dataset.operator !== undefined) {
      engine.inputOperator(button.dataset.operator);
      render();
    } else if (button.dataset.action !== undefined) {
      handleAction(button.dataset.action);
    }
  });

  function flashButton(selector) {
    const btn = document.querySelector(selector);
    if (!btn) return;
    btn.classList.add("is-pressed");
    setTimeout(() => btn.classList.remove("is-pressed"), 100);
  }

  document.addEventListener("keydown", (event) => {
    const { key } = event;

    if (key >= "0" && key <= "9") {
      event.preventDefault();
      engine.inputDigit(key);
      flashButton(`[data-digit="${key}"]`);
      render();
      return;
    }

    if (key === ".") {
      event.preventDefault();
      handleAction("decimal");
      flashButton('[data-action="decimal"]');
      return;
    }

    if (key === "+" || key === "-" || key === "*" || key === "/") {
      event.preventDefault();
      engine.inputOperator(key);
      flashButton(`[data-operator="${key}"]`);
      render();
      return;
    }

    if (key === "Enter" || key === "=") {
      event.preventDefault();
      handleAction("equals");
      flashButton('[data-action="equals"]');
      return;
    }

    if (key === "Backspace") {
      event.preventDefault();
      handleAction("backspace");
      flashButton('[data-action="backspace"]');
      return;
    }

    if (key === "%") {
      event.preventDefault();
      handleAction("percent");
      flashButton('[data-action="percent"]');
      return;
    }

    if (key === "Escape" || key.toLowerCase() === "c") {
      event.preventDefault();
      handleAction("clear");
      flashButton('[data-action="clear"]');
    }
  });

  function toggleHistory(forceState) {
    const isOpen =
      typeof forceState === "boolean" ? forceState : historyPanel.hidden;
    historyPanel.hidden = !isOpen;
    historyToggle.setAttribute("aria-expanded", String(isOpen));
  }

  historyToggle.addEventListener("click", () => toggleHistory());
  clearHistoryBtn.addEventListener("click", () => {
    history.length = 0;
    renderHistory();
  });

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("calculator-theme", theme);
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }

  themeToggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") || "dark";
    applyTheme(current === "dark" ? "light" : "dark");
  });

  (function initTheme() {
    let saved = "dark";
    try {
      saved = localStorage.getItem("calculator-theme") || "dark";
    } catch {
      saved = "dark";
    }
    applyTheme(saved);
  })();

  render();
  renderHistory();
})();

(function (global) {
  "use strict";

  const OPERATOR_SYMBOLS = {
    "+": "+",
    "-": "−",
    "*": "×",
    "/": "÷",
  };

  const MAX_DIGITS = 14;

  function normalizeNumber(value) {
    if (!Number.isFinite(value)) {
      return null;
    }
    if (Object.is(value, -0) || Math.abs(value) < 1e-15) {
      return 0;
    }
    return Number(value.toPrecision(12));
  }

  function compute(a, b, op) {
    switch (op) {
      case "+":
        return normalizeNumber(a + b);
      case "-":
        return normalizeNumber(a - b);
      case "*":
        return normalizeNumber(a * b);
      case "/":
        if (b === 0) {
          return { error: "Cannot divide by 0" };
        }
        return normalizeNumber(a / b);
      default:
        return b;
    }
  }

  function formatNumberForDisplay(rawValue) {
    if (rawValue === "" || rawValue === "-") {
      return rawValue || "0";
    }

    const num = Number(rawValue);
    if (!Number.isFinite(num)) {
      return "Error";
    }

    if (
      rawValue.includes("e") ||
      rawValue.includes("E") ||
      Math.abs(num) >= 1e12 ||
      (Math.abs(num) > 0 && Math.abs(num) < 1e-7)
    ) {
      return num.toExponential(6).replace(/\.?0+e/, "e");
    }

    const [intPart, decPart] = rawValue.split(".");
    const sign = intPart.startsWith("-") ? "-" : "";
    const digitsOnly = sign ? intPart.slice(1) : intPart;
    const formattedInt = Number(digitsOnly).toLocaleString("en-US");

    if (rawValue.includes(".")) {
      return `${sign}${formattedInt}.${decPart}`;
    }
    return `${sign}${formattedInt}`;
  }

  class CalculatorEngine {
    constructor() {
      this.reset();
    }

    reset() {
      this.currentInput = "0";
      this.previousValue = null;
      this.operator = null;
      this.waitingForOperand = false;
      this.justEvaluated = false;
      this.lastOperand = null;
      this.lastOperator = null;
      this.expression = "";
      this.error = null;
    }

    inputDigit(digit) {
      if (this.error) {
        this.reset();
      }

      if (this.justEvaluated) {
        this.previousValue = null;
        this.operator = null;
        this.expression = "";
        this.justEvaluated = false;
      }

      if (this.waitingForOperand) {
        this.currentInput = digit;
        this.waitingForOperand = false;
        return;
      }

      const rawDigits = this.currentInput.replace(/[-.]/g, "");
      if (rawDigits.length >= MAX_DIGITS) {
        return;
      }

      this.currentInput =
        this.currentInput === "0" ? digit : this.currentInput + digit;
    }

    inputDecimal() {
      if (this.error) {
        this.reset();
      }

      if (this.justEvaluated) {
        this.previousValue = null;
        this.operator = null;
        this.expression = "";
        this.justEvaluated = false;
      }

      if (this.waitingForOperand) {
        this.currentInput = "0.";
        this.waitingForOperand = false;
        return;
      }

      if (!this.currentInput.includes(".")) {
        this.currentInput += ".";
      }
    }

    backspace() {
      if (this.error) {
        this.reset();
        return;
      }

      if (this.waitingForOperand || this.justEvaluated) {
        return;
      }

      if (
        this.currentInput.length <= 1 ||
        (this.currentInput.length === 2 && this.currentInput.startsWith("-"))
      ) {
        this.currentInput = "0";
      } else {
        this.currentInput = this.currentInput.slice(0, -1);
      }
    }

    negate() {
      if (this.error) {
        this.reset();
        return;
      }

      if (this.currentInput === "0" || this.currentInput === "0.") {
        return;
      }

      this.currentInput = this.currentInput.startsWith("-")
        ? this.currentInput.slice(1)
        : "-" + this.currentInput;
    }

    percent() {
      if (this.error) {
        this.reset();
        return;
      }

      const current = Number(this.currentInput);
      let result;

      if (
        this.previousValue !== null &&
        (this.operator === "+" || this.operator === "-")
      ) {
        result = normalizeNumber((this.previousValue * current) / 100);
      } else {
        result = normalizeNumber(current / 100);
      }

      if (result === null) {
        this.error = "Error";
        return;
      }

      this.currentInput = String(result);
      this.waitingForOperand = false;
      this.justEvaluated = false;
    }

    inputOperator(nextOperator) {
      if (this.error) {
        this.reset();
      }

      const inputValue = Number(this.currentInput);

      if (this.operator && this.waitingForOperand && !this.justEvaluated) {
        this.operator = nextOperator;
        this.expression = `${formatNumberForDisplay(String(this.previousValue))} ${OPERATOR_SYMBOLS[nextOperator]}`;
        return;
      }

      if (this.previousValue === null || this.justEvaluated) {
        this.previousValue = inputValue;
      } else if (this.operator) {
        const result = compute(this.previousValue, inputValue, this.operator);
        if (result && typeof result === "object" && result.error) {
          this.error = result.error;
          return;
        }
        if (result === null) {
          this.error = "Overflow";
          return;
        }
        this.previousValue = result;
        this.currentInput = String(result);
      }

      this.operator = nextOperator;
      this.waitingForOperand = true;
      this.justEvaluated = false;
      this.expression = `${formatNumberForDisplay(String(this.previousValue))} ${OPERATOR_SYMBOLS[nextOperator]}`;
    }

    equals() {
      if (this.error) {
        this.reset();
        return null;
      }

      let left;
      let right;
      let op;

      if (this.operator && this.previousValue !== null) {
        left = this.previousValue;
        right = Number(this.currentInput);
        op = this.operator;
        this.lastOperand = right;
        this.lastOperator = op;
      } else if (this.justEvaluated && this.lastOperator && this.lastOperand !== null) {
        left = Number(this.currentInput);
        right = this.lastOperand;
        op = this.lastOperator;
      } else {
        return null;
      }

      const exprText = `${formatNumberForDisplay(String(left))} ${OPERATOR_SYMBOLS[op]} ${formatNumberForDisplay(String(right))}`;
      const result = compute(left, right, op);

      if (result && typeof result === "object" && result.error) {
        this.expression = `${exprText} =`;
        this.error = result.error;
        this.previousValue = null;
        this.operator = null;
        return null;
      }

      if (result === null) {
        this.error = "Overflow";
        this.previousValue = null;
        this.operator = null;
        return null;
      }

      const formattedResult = formatNumberForDisplay(String(result));
      this.expression = `${exprText} =`;
      this.currentInput = String(result);
      this.previousValue = result;
      this.operator = null;
      this.waitingForOperand = true;
      this.justEvaluated = true;

      return {
        expression: exprText,
        rawResult: String(result),
        formattedResult,
      };
    }

    loadValue(rawValue) {
      this.reset();
      this.currentInput = String(rawValue);
      this.justEvaluated = true;
    }

    getDisplayState() {
      const mainText = this.error
        ? this.error
        : formatNumberForDisplay(this.currentInput);

      return {
        expression: this.expression,
        main: mainText,
        isError: Boolean(this.error),
        activeOperator:
          this.waitingForOperand && !this.justEvaluated ? this.operator : null,
      };
    }
  }

  global.CalculatorEngine = CalculatorEngine;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { CalculatorEngine, formatNumberForDisplay };
  }
})(typeof window !== "undefined" ? window : globalThis);

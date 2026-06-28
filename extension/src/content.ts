type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
type UserDecision = "proceed" | "redact" | "cancel";

type Finding = {
  type: string;
  label: string;
  riskLevel: RiskLevel;
  score: number;
  evidence: string;
  index: number;
};

type ScanResult = {
  riskLevel: RiskLevel;
  riskScore: number;
  findings: Finding[];
  redactedText: string;
};

type RuntimeResponse = {
  ok?: boolean;
  error?: string;
};

declare const chrome: {
  runtime: {
    sendMessage(
      message: Record<string, unknown>,
      callback?: (response?: RuntimeResponse) => void,
    ): void;
  };
};

const patterns: Array<{
  type: string;
  label: string;
  riskLevel: RiskLevel;
  score: number;
  regex: RegExp;
}> = [
  { type: "email", label: "Email address", riskLevel: "LOW", score: 8, regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi },
  { type: "phone", label: "Phone number", riskLevel: "LOW", score: 8, regex: /\b(?:\+?1[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)\d{3}[-.\s]?\d{4}\b/g },
  { type: "ssn", label: "US Social Security number", riskLevel: "CRITICAL", score: 45, regex: /\b(?!000|666|9\d{2})\d{3}[-\s]?(?!00)\d{2}[-\s]?(?!0000)\d{4}\b/g },
  { type: "api_key", label: "API key or token", riskLevel: "CRITICAL", score: 42, regex: /\b(?:sk-[A-Za-z0-9_-]{20,}|AIza[0-9A-Za-z_-]{25,}|xox[baprs]-[A-Za-z0-9-]{20,}|gh[pousr]_[A-Za-z0-9_]{20,}|[A-Za-z0-9_]*(?:api|secret|access|private)[_-]?key[A-Za-z0-9_]*\s*[:=]\s*["']?[A-Za-z0-9_.\-]{12,})\b/gi },
  { type: "jwt", label: "JWT", riskLevel: "HIGH", score: 35, regex: /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g },
  { type: "private_key", label: "Private key", riskLevel: "CRITICAL", score: 50, regex: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/g },
  { type: "password", label: "Password-like assignment", riskLevel: "HIGH", score: 30, regex: /\b(?:password|passwd|pwd)\s*[:=]\s*["']?[^"'\s]{8,}/gi },
  { type: "financial_data", label: "Financial terms", riskLevel: "MEDIUM", score: 15, regex: /\b(?:bank account|routing number|wire transfer|payroll|invoice|revenue|credit limit|tax id)\b/gi },
  { type: "medical_data", label: "Medical terms", riskLevel: "MEDIUM", score: 18, regex: /\b(?:diagnosis|patient|medical record|prescription|hipaa|treatment|insurance claim)\b/gi },
  { type: "customer_data", label: "Customer data terms", riskLevel: "MEDIUM", score: 14, regex: /\b(?:customer list|account number|contract value|crm export|salesforce|customer id)\b/gi },
  { type: "source_code", label: "Source code", riskLevel: "MEDIUM", score: 12, regex: /\b(?:function\s+\w+\(|class\s+\w+|const\s+\w+\s*=|def\s+\w+\(|SELECT\s+.+\s+FROM|import\s+.+\s+from)\b/g },
  { type: "address", label: "Street address", riskLevel: "LOW", score: 8, regex: /\b\d{2,6}\s+[A-Z0-9][A-Z0-9.\s-]{2,}\s+(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln|Drive|Dr)\b/gi },
];

const cardCandidateRegex = /\b(?:\d[ -]*?){13,19}\b/g;
let lastBannerAt = 0;

document.addEventListener("paste", (event) => {
  const target = event.target;
  if (!isEditable(target)) {
    return;
  }

  const pastedText = event.clipboardData?.getData("text/plain") ?? "";
  if (!pastedText.trim()) {
    return;
  }

  const result = scanSensitiveText(pastedText);
  if (!shouldWarn(result)) {
    return;
  }

  event.preventDefault();
  void showWarning(result).then((decision) => {
    if (decision === "proceed") {
      insertText(target, pastedText);
    }

    if (decision === "redact") {
      insertText(target, result.redactedText);
    }

    void logEvent(result, decision);
  });
});

document.addEventListener("input", (event) => {
  const target = event.target;
  if (!isEditable(target)) {
    return;
  }

  const value = readEditableValue(target);
  if (!value || value.length < 12) {
    return;
  }

  const result = scanSensitiveText(value.slice(-5000));
  if (shouldWarn(result) && Date.now() - lastBannerAt > 12000) {
    lastBannerAt = Date.now();
    showBanner(result);
  }
});

function scanSensitiveText(input: string): ScanResult {
  const findings: Finding[] = [];

  for (const pattern of patterns) {
    for (const match of input.matchAll(pattern.regex)) {
      findings.push({
        type: pattern.type,
        label: pattern.label,
        riskLevel: pattern.riskLevel,
        score: pattern.score,
        evidence: redactEvidence(match[0]),
        index: match.index ?? 0,
      });
    }
  }

  for (const match of input.matchAll(cardCandidateRegex)) {
    const digits = match[0].replace(/\D/g, "");
    if (digits.length >= 13 && digits.length <= 19 && luhnValid(digits)) {
      findings.push({
        type: "credit_card",
        label: "Credit card number",
        riskLevel: "CRITICAL",
        score: 45,
        evidence: `**** **** **** ${digits.slice(-4)}`,
        index: match.index ?? 0,
      });
    }
  }

  const riskScore = Math.min(100, findings.reduce((sum, finding) => sum + finding.score, 0));

  return {
    riskLevel: scoreToRiskLevel(riskScore, findings),
    riskScore,
    findings: findings.sort((a, b) => b.score - a.score || a.index - b.index).slice(0, 25),
    redactedText: redactText(input),
  };
}

function shouldWarn(result: ScanResult) {
  return result.riskLevel === "MEDIUM" || result.riskLevel === "HIGH" || result.riskLevel === "CRITICAL";
}

function showWarning(result: ScanResult) {
  return new Promise<UserDecision>((resolve) => {
    const modal = document.createElement("div");
    modal.className = "asg-guard-modal";
    modal.innerHTML = `
      <div class="asg-guard-panel" role="dialog" aria-modal="true" aria-label="AI ShadowGuard warning">
        <p class="asg-eyebrow">AI ShadowGuard</p>
        <h2>Sensitive content detected</h2>
        <p>Risk level: <span class="asg-risk">${result.riskLevel}</span> (${result.riskScore}/100). Review before sending this content to a public AI tool.</p>
        <ul>
          ${result.findings.slice(0, 5).map((finding) => `<li>${escapeHtml(finding.label)}: ${escapeHtml(finding.evidence)}</li>`).join("")}
        </ul>
        <div class="asg-guard-actions">
          <button type="button" data-action="cancel">Cancel</button>
          <button type="button" data-action="redact">Redact & continue</button>
          <button type="button" data-action="proceed">Proceed anyway</button>
        </div>
      </div>
    `;

    modal.addEventListener("click", (event) => {
      const button = (event.target as Element).closest("button");
      const action = button?.getAttribute("data-action") as UserDecision | null;
      if (!action) {
        return;
      }

      modal.remove();
      resolve(action);
    });

    document.documentElement.append(modal);
  });
}

function showBanner(result: ScanResult) {
  const existing = document.querySelector(".asg-guard-banner");
  existing?.remove();

  const banner = document.createElement("div");
  banner.className = "asg-guard-banner";
  banner.textContent = `AI ShadowGuard detected ${result.riskLevel.toLowerCase()} risk content. Paste actions will be reviewed before sending.`;
  document.documentElement.append(banner);
  setTimeout(() => banner.remove(), 8000);
}

async function logEvent(result: ScanResult, decision: UserDecision) {
  const payload = {
    occurredAt: new Date().toISOString(),
    domain: location.hostname,
    url: location.href,
    action: "PASTE",
    riskLevel: result.riskLevel,
    riskScore: result.riskScore,
    decision,
    findings: result.findings.map(({ type, label, riskLevel, evidence }) => ({
      type,
      label,
      riskLevel,
      evidence,
    })),
    redactedPreview: result.redactedText.slice(0, 4000),
  };

  chrome.runtime.sendMessage({ type: "ASG_LOG_EVENT", payload });
}

function isEditable(target: EventTarget | null): target is HTMLElement {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  const tagName = target.tagName.toLowerCase();
  return tagName === "textarea" || tagName === "input" || target.isContentEditable;
}

function readEditableValue(target: HTMLElement) {
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
    return target.value;
  }

  return target.innerText;
}

function insertText(target: HTMLElement, text: string) {
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
    const start = target.selectionStart ?? target.value.length;
    const end = target.selectionEnd ?? target.value.length;
    target.setRangeText(text, start, end, "end");
    target.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
    return;
  }

  target.focus();
  document.execCommand("insertText", false, text);
}

function redactText(input: string) {
  let redacted = input;

  for (const pattern of patterns) {
    redacted = redacted.replace(pattern.regex, `[redacted-${pattern.type}]`);
  }

  redacted = redacted.replace(cardCandidateRegex, (value) => {
    const digits = value.replace(/\D/g, "");
    return luhnValid(digits) ? "[redacted-credit-card]" : value;
  });

  return redacted;
}

function scoreToRiskLevel(score: number, findings: Finding[]): RiskLevel {
  if (findings.some((finding) => finding.riskLevel === "CRITICAL") || score >= 80) {
    return "CRITICAL";
  }

  if (findings.some((finding) => finding.riskLevel === "HIGH") || score >= 50) {
    return "HIGH";
  }

  if (findings.some((finding) => finding.riskLevel === "MEDIUM") || score >= 20) {
    return "MEDIUM";
  }

  return "LOW";
}

function redactEvidence(value: string) {
  if (value.length <= 8) {
    return "[redacted]";
  }

  return `${value.slice(0, 3)}...[redacted]...${value.slice(-3)}`;
}

function luhnValid(value: string) {
  let sum = 0;
  let doubleDigit = false;

  for (let index = value.length - 1; index >= 0; index -= 1) {
    let digit = Number(value[index]);

    if (doubleDigit) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    doubleDigit = !doubleDigit;
  }

  return sum > 0 && sum % 10 === 0;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const escapes: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return escapes[character] ?? character;
  });
}

export type LocalRiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type ScannerFindingType =
  | "email"
  | "phone"
  | "ssn"
  | "credit_card"
  | "api_key"
  | "jwt"
  | "private_key"
  | "password"
  | "customer_data"
  | "financial_data"
  | "medical_data"
  | "source_code"
  | "address";

export type ScannerFinding = {
  type: ScannerFindingType;
  label: string;
  riskLevel: LocalRiskLevel;
  score: number;
  evidence: string;
  index: number;
};

export type LocalScanResult = {
  riskLevel: LocalRiskLevel;
  riskScore: number;
  decision: "ALLOW" | "WARN" | "BLOCK" | "NEEDS_REVIEW";
  findings: ScannerFinding[];
  redactedText: string;
};

const PATTERNS: Array<{
  type: ScannerFindingType;
  label: string;
  riskLevel: LocalRiskLevel;
  score: number;
  regex: RegExp;
}> = [
  {
    type: "email",
    label: "Email address",
    riskLevel: "LOW",
    score: 8,
    regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
  },
  {
    type: "phone",
    label: "Phone number",
    riskLevel: "LOW",
    score: 8,
    regex: /\b(?:\+?1[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)\d{3}[-.\s]?\d{4}\b/g,
  },
  {
    type: "ssn",
    label: "US Social Security number",
    riskLevel: "CRITICAL",
    score: 45,
    regex: /\b(?!000|666|9\d{2})\d{3}[-\s]?(?!00)\d{2}[-\s]?(?!0000)\d{4}\b/g,
  },
  {
    type: "api_key",
    label: "API key or token",
    riskLevel: "CRITICAL",
    score: 42,
    regex:
      /\b(?:sk-[A-Za-z0-9_-]{20,}|AIza[0-9A-Za-z_-]{25,}|xox[baprs]-[A-Za-z0-9-]{20,}|gh[pousr]_[A-Za-z0-9_]{20,}|[A-Za-z0-9_]*(?:api|secret|access|private)[_-]?key[A-Za-z0-9_]*\s*[:=]\s*["']?[A-Za-z0-9_.\-]{12,})\b/gi,
  },
  {
    type: "jwt",
    label: "JWT",
    riskLevel: "HIGH",
    score: 35,
    regex: /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g,
  },
  {
    type: "private_key",
    label: "Private key",
    riskLevel: "CRITICAL",
    score: 50,
    regex: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/g,
  },
  {
    type: "password",
    label: "Password-like assignment",
    riskLevel: "HIGH",
    score: 30,
    regex: /\b(?:password|passwd|pwd)\s*[:=]\s*["']?[^"'\s]{8,}/gi,
  },
  {
    type: "financial_data",
    label: "Financial terms",
    riskLevel: "MEDIUM",
    score: 15,
    regex: /\b(?:bank account|routing number|wire transfer|payroll|invoice|revenue|credit limit|tax id)\b/gi,
  },
  {
    type: "medical_data",
    label: "Medical terms",
    riskLevel: "MEDIUM",
    score: 18,
    regex: /\b(?:diagnosis|patient|medical record|prescription|hipaa|treatment|insurance claim)\b/gi,
  },
  {
    type: "customer_data",
    label: "Customer data terms",
    riskLevel: "MEDIUM",
    score: 14,
    regex: /\b(?:customer list|account number|contract value|crm export|salesforce|customer id)\b/gi,
  },
  {
    type: "source_code",
    label: "Source code",
    riskLevel: "MEDIUM",
    score: 12,
    regex: /\b(?:function\s+\w+\(|class\s+\w+|const\s+\w+\s*=|def\s+\w+\(|SELECT\s+.+\s+FROM|import\s+.+\s+from)\b/g,
  },
  {
    type: "address",
    label: "Street address",
    riskLevel: "LOW",
    score: 8,
    regex: /\b\d{2,6}\s+[A-Z0-9][A-Z0-9.\s-]{2,}\s+(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln|Drive|Dr)\b/gi,
  },
];

const CARD_CANDIDATE_RE = /\b(?:\d[ -]*?){13,19}\b/g;

export function scanSensitiveText(input: string): LocalScanResult {
  const findings: ScannerFinding[] = [];

  for (const pattern of PATTERNS) {
    for (const match of input.matchAll(pattern.regex)) {
      const value = match[0];
      findings.push({
        type: pattern.type,
        label: pattern.label,
        riskLevel: pattern.riskLevel,
        score: pattern.score,
        evidence: redactEvidence(value),
        index: match.index ?? 0,
      });
    }
  }

  for (const match of input.matchAll(CARD_CANDIDATE_RE)) {
    const digits = match[0].replace(/\D/g, "");
    if (digits.length >= 13 && digits.length <= 19 && luhnValid(digits)) {
      findings.push({
        type: "credit_card",
        label: "Credit card number",
        riskLevel: "CRITICAL",
        score: 45,
        evidence: redactCard(digits),
        index: match.index ?? 0,
      });
    }
  }

  const riskScore = Math.min(100, findings.reduce((total, finding) => total + finding.score, 0));
  const riskLevel = scoreToRiskLevel(riskScore, findings);

  return {
    riskLevel,
    riskScore,
    decision: riskLevel === "CRITICAL" ? "BLOCK" : riskLevel === "HIGH" ? "NEEDS_REVIEW" : riskLevel === "MEDIUM" ? "WARN" : "ALLOW",
    findings: findings.sort((a, b) => b.score - a.score || a.index - b.index).slice(0, 25),
    redactedText: redactText(input),
  };
}

export function redactText(input: string) {
  let redacted = input;

  for (const pattern of PATTERNS) {
    redacted = redacted.replace(pattern.regex, `[redacted-${pattern.type}]`);
  }

  redacted = redacted.replace(CARD_CANDIDATE_RE, (value) => {
    const digits = value.replace(/\D/g, "");
    return luhnValid(digits) ? "[redacted-credit-card]" : value;
  });

  return redacted;
}

function scoreToRiskLevel(score: number, findings: ScannerFinding[]): LocalRiskLevel {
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

function redactCard(digits: string) {
  return `**** **** **** ${digits.slice(-4)}`;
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

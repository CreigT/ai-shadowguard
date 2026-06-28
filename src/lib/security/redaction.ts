const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE_RE = /\+?\d[\d\s().-]{7,}\d/g;
const SECRET_RE = /(sk-[A-Za-z0-9_-]{16,}|AIza[0-9A-Za-z_-]{20,}|[A-Za-z0-9_]*api[_-]?key[A-Za-z0-9_]*\s*[:=]\s*["']?[^"'\s]+)/gi;

export function redactSensitiveText(value: string) {
  return value
    .replace(EMAIL_RE, "[redacted-email]")
    .replace(PHONE_RE, "[redacted-phone]")
    .replace(SECRET_RE, "[redacted-secret]");
}

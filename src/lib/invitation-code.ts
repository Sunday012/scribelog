const readable = /^SL(?:[- ]?[2-9A-HJ-NP-Z]{6}){4}$/i;
const legacy = /^[0-9a-f]{64}$/i;

export function normalizeInvitationCode(raw: unknown, allowReadable = true): string | null {
  if (typeof raw !== "string") return null;
  const code = raw.trim();
  if (legacy.test(code)) return code.toLowerCase();
  if (!allowReadable || !readable.test(code)) return null;
  const payload = code.slice(2).toUpperCase().replace(/[- ]/g, "");
  return "SL-" + payload.match(/.{6}/g)!.join("-");
}

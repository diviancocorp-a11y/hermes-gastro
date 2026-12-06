const CATEGORIES = ["aporte", "embajada", "artista", "evento", "otro"] as const;
const PROJECTS = ["libertad-y-paz", "fundacion"] as const;
const ALLOWED_FIELDS = new Set([
  "request_id", "category", "name", "email", "phone", "message",
  "organization", "country", "discipline", "portfolio", "project", "consent", "website",
]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;
const PHONE = /^\+?[0-9 ()-]+$/;
const MAX_BODY_BYTES = 16 * 1024;

function boundedString(value: unknown, min: number, max: number, multiline = false) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  // Los textos de una linea no aceptan saltos ni caracteres de control.
  const printable = multiline ? trimmed.replace(/[\r\n\t]/g, "") : trimmed;
  if (/[\u0000-\u001f\u007f]/.test(printable)) return null;
  return trimmed.length >= min && trimmed.length <= max ? trimmed : null;
}

function oneOf<T extends string>(value: unknown, options: readonly T[]): T | null {
  return options.includes(value as T) ? value as T : null;
}

function isWebUrl(value: string) {
  try {
    const url = new URL(value);
    return /^https?:\/\//.test(value) && Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function validateFoundationContact(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const b = value as Record<string, unknown>;
  if (Object.keys(b).some((key) => !ALLOWED_FIELDS.has(key))) return null;
  if (b.consent !== true || b.website !== "") return null;

  const id = typeof b.request_id === "string" && UUID.test(b.request_id) ? b.request_id.toLowerCase() : null;
  const category = oneOf(b.category, CATEGORIES);
  const name = boundedString(b.name, 2, 120);
  const email = boundedString(b.email, 3, 254);
  const rawPhone = boundedString(b.phone, 8, 30);
  const phone = rawPhone && PHONE.test(rawPhone) ? rawPhone.replace(/[ ()-]/g, "") : null;
  const message = boundedString(b.message, 1, 3000, true);

  if (!id || !category || !name || !email || !EMAIL.test(email) ||
    !phone || !/^\+?[0-9]{8,15}$/.test(phone) || !message) return null;

  const optional = { organization: 160, country: 80, discipline: 120, portfolio: 500 };
  const details: Partial<Record<keyof typeof optional, string>> = {};
  for (const key of Object.keys(optional) as (keyof typeof optional)[]) {
    if (b[key] === undefined || b[key] === "") continue;
    const field = boundedString(b[key], 1, optional[key]);
    if (!field || (key === "portfolio" && !isWebUrl(field))) return null;
    details[key] = field;
  }
  const project = oneOf(b.project, PROJECTS);
  if (category === "aporte" ? !project : b.project !== undefined) return null;

  return { id, category, name, email, phone, message, project, ...details };
}

export async function readFoundationContactBody(req: Request) {
  if (Number(req.headers.get("content-length")) > MAX_BODY_BYTES) return { tooLarge: true };
  if (!req.body) return { value: null };
  const reader = req.body.getReader();
  const bytes = new Uint8Array(MAX_BODY_BYTES);
  let offset = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) return { value: JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, offset))) as unknown };
      if (offset + value.length > MAX_BODY_BYTES) {
        void reader.cancel().catch(() => {});
        return { tooLarge: true };
      }
      bytes.set(value, offset);
      offset += value.length;
    }
  } catch {
    return { value: null };
  } finally {
    reader.releaseLock();
  }
}

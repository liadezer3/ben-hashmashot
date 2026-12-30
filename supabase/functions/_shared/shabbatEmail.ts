export const JERUSALEM_TIME_ZONE = "Asia/Jerusalem";

export type ShabbatEmailType = "weekly" | "reminder";

export interface ShabbatTimes {
  candle_lighting_time: string;
  candle_lighting_date: string;
  havdalah_time: string;
  parasha: string;
}

export interface HolidayInfo {
  name: string;
  date: string;
  time?: string;
  type: "holiday" | "fast" | "rosh_chodesh";
}

export interface ShabbatEmailJob {
  userId: string;
  email: string;
  type: ShabbatEmailType;
  weekKey: string;
  city: string;
  shabbatTimes: ShabbatTimes | null;
  holidays: HolidayInfo[];
  remainingMinutes: number;
}

const CITY_HEBREW_NAMES: Record<string, string> = {
  jerusalem: "ירושלים",
  "tel aviv": "תל אביב",
  haifa: "חיפה",
  "beer sheva": "באר שבע",
  beersheba: "באר שבע",
  netanya: "נתניה",
  ashdod: "אשדוד",
  "bnei brak": "בני ברק",
  "petah tikva": "פתח תקווה",
  "ramat gan": "רמת גן",
  "maale adumim": "מעלה אדומים",
  "ma'ale adumim": "מעלה אדומים",
  "rishon lezion": "ראשון לציון",
  "rishon le zion": "ראשון לציון",
  holon: "חולון",
  "bat yam": "בת ים",
  rehovot: "רחובות",
  "modiin": "מודיעין",
  "modi'in": "מודיעין",
  ashkelon: "אשקלון",
  "kfar saba": "כפר סבא",
  herzliya: "הרצליה",
  raanana: "רעננה",
  "ra'anana": "רעננה",
  safed: "צפת",
  tiberias: "טבריה",
  eilat: "אילת",
  "beit shemesh": "בית שמש",
};

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Stores and renders the portion name without a duplicated "פרשת" prefix. */
export function normalizeParasha(parasha: string): string {
  return parasha.trim().replace(/^(?:(?:פרשת|Parashat)\s+)+/i, "").trim();
}

export function formatParasha(parasha: string): string {
  const name = normalizeParasha(parasha);
  return name ? `פרשת ${name}` : "פרשת השבוע";
}

export function getCityDisplayName(city: string): string {
  const trimmed = city.trim();
  return CITY_HEBREW_NAMES[trimmed] ?? CITY_HEBREW_NAMES[trimmed.toLowerCase()] ?? trimmed;
}

export interface IsraelDateTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  dayOfWeek: number;
  dateKey: string;
}

/** Reads wall-clock fields directly in Asia/Jerusalem; never reinterprets them as UTC. */
export function getIsraelDateTimeParts(date: Date): IsraelDateTimeParts {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: JERUSALEM_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    weekday: "short",
  });
  const values: Record<string, string> = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== "literal") values[part.type] = part.value;
  }

  const year = values["year"];
  const month = values["month"];
  const day = values["day"];
  const hour = values["hour"];
  const minute = values["minute"];
  const weekday = values["weekday"];
  if (!year || !month || !day || !hour || !minute || !weekday) {
    throw new Error("Unable to read Asia/Jerusalem date and time");
  }

  const dayOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(weekday);
  if (dayOfWeek < 0) throw new Error(`Unexpected weekday: ${weekday}`);

  return {
    year: Number(year),
    month: Number(month),
    day: Number(day),
    hour: Number(hour),
    minute: Number(minute),
    dayOfWeek,
    dateKey: `${year}-${month}-${day}`,
  };
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const date = new Date(`${dateKey}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) throw new Error(`Invalid date key: ${dateKey}`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** The Friday candle-lighting date is the stable key for that Shabbat week. */
export function getShabbatWeekKey(candleLightingDate: string | undefined, now: Date): string {
  if (candleLightingDate) {
    const candleDate = new Date(candleLightingDate);
    if (!Number.isNaN(candleDate.getTime())) return getIsraelDateTimeParts(candleDate).dateKey;
  }
  const parts = getIsraelDateTimeParts(now);
  return addDaysToDateKey(parts.dateKey, (5 - parts.dayOfWeek + 7) % 7);
}

/** A one-minute window makes a cron run due only during the requested minute. */
export function isIsraelTimeDue(targetTime: string, now: Date): boolean {
  const match = targetTime.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return false;
  const parts = getIsraelDateTimeParts(now);
  return parts.hour === Number(match[1]) && parts.minute === Number(match[2]);
}

export function shouldSendWeeklyEmail(args: {
  now: Date;
  frequency: string;
  morningTime: string;
  holidayTime?: string;
  isHolidayEve: boolean;
}): boolean {
  const targetTime = args.frequency === "holidays_only"
    ? args.holidayTime ?? args.morningTime
    : args.morningTime;
  if (!isIsraelTimeDue(targetTime, args.now)) return false;
  if (args.frequency === "daily") return true;
  if (args.frequency === "holidays_only") return args.isHolidayEve;
  return getIsraelDateTimeParts(args.now).dayOfWeek === 5;
}

export interface ReminderTiming {
  due: boolean;
  targetDate: Date;
  remainingMinutes: number;
}

/** Compares real instants, then checks the exact target minute in Jerusalem. */
export function getReminderTiming(
  candleLightingDate: string,
  hoursBefore: number,
  now: Date,
): ReminderTiming {
  const candleMs = new Date(candleLightingDate).getTime();
  const targetDate = new Date(candleMs - hoursBefore * 60 * 60 * 1000);
  if (!Number.isFinite(candleMs) || !Number.isFinite(targetDate.getTime())) {
    return { due: false, targetDate: new Date(Number.NaN), remainingMinutes: 0 };
  }

  const elapsedMs = now.getTime() - targetDate.getTime();
  return {
    due: elapsedMs >= 0 && elapsedMs < 60_000,
    targetDate,
    remainingMinutes: Math.max(0, Math.ceil((candleMs - now.getTime()) / 60_000)),
  };
}

export function formatRemainingTime(minutes: number): string {
  if (minutes === 1) return "דקה";
  if (minutes === 60) return "שעה";
  if (minutes > 0 && minutes % 60 === 0) return `${minutes / 60} שעות`;
  return `${minutes} דקות`;
}

export function buildShabbatEmailIdempotencyKey(
  type: ShabbatEmailType,
  weekKey: string,
  email: string,
): string {
  return `shabbat:${type}:${weekKey}:${normalizeEmail(email)}`;
}

/** Keeps the first job for each recipient + week + email type. */
export function addShabbatEmailJob(
  jobs: Map<string, ShabbatEmailJob>,
  job: ShabbatEmailJob,
): void {
  const normalizedEmail = normalizeEmail(job.email);
  const key = buildShabbatEmailIdempotencyKey(job.type, job.weekKey, normalizedEmail);
  if (!jobs.has(key)) jobs.set(key, { ...job, email: normalizedEmail });
}

export function createShabbatEmailSubject(
  type: ShabbatEmailType,
  parasha: string,
  remainingMinutes = 120,
): string {
  return type === "weekly"
    ? `🕯️ זמני שבת השבוע - ${formatParasha(parasha)}`
    : `⏰ שבת נכנסת בעוד ${formatRemainingTime(remainingMinutes)}!`;
}

const APP_URL = "https://ben-hashmashot.lovable.app";
const APP_LOGO_URL = "https://ben-hashmashot.lovable.app/icon-512.png";

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

export function createShabbatEmailHtml(
  shabbatTimes: ShabbatTimes | null,
  city: string,
  type: ShabbatEmailType,
  remainingMinutes = 120,
  holidays: HolidayInfo[] = [],
): string {
  const title = type === "weekly"
    ? "🕯️ זמני שבת השבוע"
    : `⏰ שבת נכנסת בעוד ${formatRemainingTime(remainingMinutes)}!`;

  const holidayHtml = holidays.length > 0 ? `
    <div style="background: rgba(255,255,255,0.1); padding: 12px; border-radius: 8px; margin-top: 15px;">
      <h3 style="margin: 0 0 10px 0; font-size: 16px;">📆 אירועים קרובים:</h3>
      ${holidays.map((holiday) => {
        const icon = holiday.type === "holiday" ? "🎉" : holiday.type === "fast" ? "🕯️" : "🌙";
        return `<p style="margin: 5px 0; font-size: 14px;">${icon} ${escapeHtml(holiday.name)}${holiday.time ? ` - סיום: ${escapeHtml(holiday.time)}` : ""}</p>`;
      }).join("")}
    </div>
  ` : "";

  const promoFooter = `
    <div style="margin-top: 30px; padding-top: 20px; border-top: 2px solid rgba(255,255,255,0.3);">
      <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 15px;">
        <tr>
          <td align="center">
            <img src="${APP_LOGO_URL}" alt="בין השמשות" width="80" height="80" style="border-radius: 50%; border: 3px solid rgba(255,255,255,0.5);" />
          </td>
        </tr>
      </table>
      <div style="text-align: center; color: rgba(255,255,255,0.95);">
        <h3 style="margin: 10px 0 5px 0; font-size: 18px;">✨ בין השמשות - זמני שבת וחג ✨</h3>
        <p style="margin: 5px 0; font-size: 14px; opacity: 0.9;">האפליקציה המשפחתית שלך לזמני שבת</p>
        <a href="${APP_URL}" style="display: inline-block; padding: 10px 25px; background: rgba(255,255,255,0.25); color: white; text-decoration: none; border-radius: 25px; font-weight: bold; margin-top: 10px;">פתח את האפליקציה 🚀</a>
      </div>
    </div>
  `;

  if (shabbatTimes) {
    return `
      <div dir="rtl" style="font-family: Arial, sans-serif; padding: 20px; background: linear-gradient(135deg, #D97706 0%, #92400E 100%); border-radius: 12px; color: white;">
        <h1 style="margin: 0 0 20px 0;">${title}</h1>
        <p style="font-size: 18px; margin-bottom: 15px; opacity: 0.95;">📖 ${formatParasha(shabbatTimes.parasha)}</p>
        <div style="background: rgba(255,255,255,0.15); padding: 15px; border-radius: 8px; margin-bottom: 15px;">
          <p style="font-size: 18px; margin: 5px 0;">📍 ${escapeHtml(getCityDisplayName(city))}</p>
          <p style="font-size: 18px; margin: 5px 0;">🕯️ הדלקת נרות: <strong>${escapeHtml(shabbatTimes.candle_lighting_time)}</strong></p>
          <p style="font-size: 18px; margin: 5px 0;">🌙 צאת שבת: <strong>${escapeHtml(shabbatTimes.havdalah_time)}</strong></p>
        </div>
        ${holidayHtml}
        <p style="font-size: 16px; opacity: 0.9;">שבת שלום ומבורך! ✨</p>
        ${promoFooter}
      </div>
    `;
  }

  return `
    <div dir="rtl" style="font-family: Arial, sans-serif; padding: 20px; background: linear-gradient(135deg, #D97706 0%, #92400E 100%); border-radius: 12px; color: white;">
      <h1 style="margin: 0 0 20px 0;">${title}</h1>
      <p style="font-size: 16px;">שבת שלום!</p>
      ${promoFooter}
    </div>
  `;
}

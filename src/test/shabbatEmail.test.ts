import { describe, expect, it } from "vitest";
import {
  addShabbatEmailJob,
  buildShabbatEmailIdempotencyKey,
  createShabbatEmailHtml,
  createShabbatEmailSubject,
  formatParasha,
  getCityDisplayName,
  getIsraelDateTimeParts,
  getReminderTiming,
  shouldSendWeeklyEmail,
  type ShabbatEmailJob,
} from "../../supabase/functions/_shared/shabbatEmail.ts";

const shabbatTimes = {
  candle_lighting_time: "15:58",
  candle_lighting_date: "2027-01-01T15:58:00+02:00",
  havdalah_time: "17:12",
  parasha: "פרשת שמות",
};

describe("Shabbat email content", () => {
  it("renders פרשת שמות once even when Hebcal already includes the prefix", () => {
    expect(formatParasha("פרשת שמות")).toBe("פרשת שמות");
    expect(createShabbatEmailSubject("weekly", "פרשת שמות")).toBe("🕯️ זמני שבת השבוע - פרשת שמות");
    expect(createShabbatEmailSubject("weekly", "פרשת פרשת שמות")).not.toContain("פרשת פרשת");
  });

  it("shows Jerusalem in Hebrew in the email body", () => {
    expect(getCityDisplayName("Jerusalem")).toBe("ירושלים");
    const html = createShabbatEmailHtml(shabbatTimes, "Jerusalem", "weekly");
    expect(html).toContain("📍 ירושלים");
    expect(html).not.toContain("📍 Jerusalem");
    expect(html).toContain("📖 פרשת שמות");
  });
});

describe("Shabbat email deduplication", () => {
  it("uses one stable key per recipient, week and email type", () => {
    const first = buildShabbatEmailIdempotencyKey("weekly", "2027-01-01", " User@Example.com ");
    expect(first).toBe("shabbat:weekly:2027-01-01:user@example.com");
    expect(buildShabbatEmailIdempotencyKey("reminder", "2027-01-01", "user@example.com")).not.toBe(first);
    expect(buildShabbatEmailIdempotencyKey("weekly", "2027-01-08", "user@example.com")).not.toBe(first);
  });

  it("queues only one job when the same address arrives through several users", () => {
    const jobs = new Map<string, ShabbatEmailJob>();
    const base: ShabbatEmailJob = {
      userId: "user-a",
      email: "User@Example.com",
      type: "weekly",
      weekKey: "2027-01-01",
      city: "Jerusalem",
      shabbatTimes,
      holidays: [],
      remainingMinutes: 120,
    };
    addShabbatEmailJob(jobs, base);
    addShabbatEmailJob(jobs, { ...base, userId: "user-b", email: "user@example.com" });
    addShabbatEmailJob(jobs, { ...base, type: "reminder" });
    expect(jobs.size).toBe(2);
    expect([...jobs.values()].filter((job) => job.type === "weekly")).toHaveLength(1);
  });
});

describe("Asia/Jerusalem scheduling", () => {
  it("sends the weekly email on Friday morning, not Wednesday or Saturday", () => {
    const friday = new Date("2027-01-01T06:00:00Z"); // 08:00 in Jerusalem (UTC+2)
    const settings = { frequency: "weekly", morningTime: "08:00", isHolidayEve: false };
    expect(getIsraelDateTimeParts(friday)).toMatchObject({ dayOfWeek: 5, hour: 8, minute: 0 });
    expect(shouldSendWeeklyEmail({ ...settings, now: friday })).toBe(true);
    expect(shouldSendWeeklyEmail({ ...settings, now: new Date("2026-12-30T10:00:00Z") })).toBe(false);
    expect(shouldSendWeeklyEmail({ ...settings, now: new Date("2027-01-02T06:00:00Z") })).toBe(false);
    expect(shouldSendWeeklyEmail({ ...settings, now: new Date("2027-01-01T06:01:00Z") })).toBe(false);
  });

  it("handles Israel summer time without a fixed UTC offset", () => {
    const summerFriday = new Date("2027-07-02T05:00:00Z"); // 08:00 in Jerusalem (UTC+3)
    expect(shouldSendWeeklyEmail({
      now: summerFriday,
      frequency: "weekly",
      morningTime: "08:00",
      isHolidayEve: false,
    })).toBe(true);
  });

  it("sends the reminder exactly two hours before candle lighting", () => {
    const candle = "2027-01-01T15:58:00+02:00";
    const exactTarget = new Date("2027-01-01T11:58:00Z"); // 13:58 in Jerusalem
    const timing = getReminderTiming(candle, 2, exactTarget);
    expect(timing.due).toBe(true);
    expect(timing.remainingMinutes).toBe(120);
    expect(createShabbatEmailSubject("reminder", "פרשת שמות", timing.remainingMinutes))
      .toBe("⏰ שבת נכנסת בעוד 2 שעות!");
    expect(getReminderTiming(candle, 2, new Date("2027-01-01T11:57:00Z")).due).toBe(false);
    expect(getReminderTiming(candle, 2, new Date("2027-01-01T11:59:00Z")).due).toBe(false);
    expect(getReminderTiming(candle, 2, new Date("2027-01-01T10:00:00Z")).due).toBe(false);
  });
});


describe("persistent delivery claims", () => {
  it("sends once for three concurrent calls and a repeated invocation", async () => {
    const { deliverShabbatEmail } = await import("../../supabase/functions/_shared/shabbatEmailDelivery.ts");
    const claims = new Map<string, string>();
    const accepted: string[] = [];
    const sent: string[] = [];
    const store = {
      claim: async (key: string) => {
        if (claims.has(key)) return null;
        claims.set(key, "delivery-1");
        return "delivery-1";
      },
      send: async (key: string) => { accepted.push(key); return "provider-1"; },
      markSent: async (id: string) => { sent.push(id); },
      markFailed: async () => { throw new Error("Unexpected failure"); },
    };
    const job: ShabbatEmailJob = {
      userId: "user-a", email: "User@Example.com", type: "weekly", weekKey: "2027-01-01",
      city: "Jerusalem", shabbatTimes, holidays: [], remainingMinutes: 120,
    };
    const results = await Promise.all([
      deliverShabbatEmail(job, store),
      deliverShabbatEmail({ ...job, email: "user@example.com" }, store),
      deliverShabbatEmail(job, store),
    ]);
    expect(results.sort()).toEqual(["duplicate", "duplicate", "sent"]);
    expect(await deliverShabbatEmail(job, store)).toBe("duplicate");
    expect(accepted).toEqual(["shabbat:weekly:2027-01-01:user@example.com"]);
    expect(sent).toEqual(["delivery-1"]);
  });

  it("does not contact the provider when the database cannot claim the mail", async () => {
    const { deliverShabbatEmail } = await import("../../supabase/functions/_shared/shabbatEmailDelivery.ts");
    let providerCalls = 0;
    const job: ShabbatEmailJob = {
      userId: "user-a", email: "user@example.com", type: "reminder", weekKey: "2027-01-01",
      city: "Jerusalem", shabbatTimes, holidays: [], remainingMinutes: 120,
    };
    await expect(deliverShabbatEmail(job, {
      claim: async () => { throw new Error("Database unavailable"); },
      send: async () => { providerCalls++; return null; },
      markSent: async () => {}, markFailed: async () => {},
    })).rejects.toThrow("Database unavailable");
    expect(providerCalls).toBe(0);
  });
});

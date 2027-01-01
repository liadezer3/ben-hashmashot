import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { israelZmanimParams } from "../_shared/israelZmanim.ts";
import {
  addShabbatEmailJob, createShabbatEmailHtml,
  createShabbatEmailSubject, getIsraelDateTimeParts, getReminderTiming,
  getShabbatWeekKey, normalizeEmail, normalizeParasha, shouldSendWeeklyEmail,
  type ShabbatEmailJob,
} from "../_shared/shabbatEmail.ts";
import { deliverShabbatEmail } from "../_shared/shabbatEmailDelivery.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const APP_URL = 'https://ben-hashmashot.lovable.app';

interface PushSubscription {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  user_id: string;
}

interface NotificationPreference {
  user_id: string;
  phone: string | null;
  email: string | null;
  morning_time: string | null;
  hours_before_shabbat: number | null;
  days_before_shabbat: number | null;
  shabbat_reminder_time: string | null;
  push_enabled: boolean | null;
  email_enabled: boolean | null;
  sms_enabled: boolean | null;
  whatsapp_enabled: boolean | null;
  telegram_enabled: boolean | null;
  telegram_chat_id: string | null;
  // per-channel frequency
  email_frequency: string | null;
  email_morning_time: string | null;
  email_days_before_shabbat: number | null;
  email_reminder_time: string | null;
  push_frequency: string | null;
  push_morning_time: string | null;
  push_days_before_shabbat: number | null;
  push_reminder_time: string | null;
  sms_frequency: string | null;
  sms_morning_time: string | null;
  sms_days_before_shabbat: number | null;
  sms_reminder_time: string | null;
  whatsapp_frequency: string | null;
  whatsapp_morning_time: string | null;
  whatsapp_days_before_shabbat: number | null;
  whatsapp_reminder_time: string | null;
  telegram_frequency: string | null;
  telegram_morning_time: string | null;
  telegram_days_before_shabbat: number | null;
  telegram_reminder_time: string | null;
}

interface Profile {
  id: string;
  city: string | null;
  phone: string | null;
}

interface ShabbatTimes {
  candle_lighting_time: string;
  candle_lighting_date: string;
  havdalah_time: string;
  parasha: string;
}

interface HolidayInfo {
  name: string;
  date: string;
  time?: string;
  type: 'holiday' | 'fast' | 'rosh_chodesh';
}

interface ChannelResult {
  success: boolean;
  error: string | null;
}

// City to GeoID mapping
const CITY_GEO_IDS: Record<string, string> = {
  "Jerusalem": "281184",
  "ירושלים": "281184",
  "Tel Aviv": "293397",
  "תל אביב": "293397",
  "Haifa": "294801",
  "חיפה": "294801",
  "Beer Sheva": "295530",
  "באר שבע": "295530",
  "Netanya": "294098",
  "נתניה": "294098",
  "Ashdod": "295629",
  "אשדוד": "295629",
  "Bnei Brak": "295514",
  "בני ברק": "295514",
  "Petah Tikva": "293918",
  "פתח תקווה": "293918",
  "Ramat Gan": "293788",
  "רמת גן": "293788",
};

async function getShabbatAndHolidayTimes(city: string = "Jerusalem"): Promise<{ shabbat: ShabbatTimes | null; holidays: HolidayInfo[] }> {
  try {
    const geoId = CITY_GEO_IDS[city] || "281184";
    const response = await fetch(
      `https://www.hebcal.com/shabbat?cfg=json&geonameid=${geoId}&M=on&lg=he${israelZmanimParams(city)}`
    );

    if (!response.ok) return { shabbat: null, holidays: [] };

    const data = await response.json();
    
    let candleLighting = "";
    let candleDate = "";
    let havdalah = "";
    let parasha = "";
    const holidays: HolidayInfo[] = [];

    for (const item of data.items || []) {
      if (item.category === "candles" && getIsraelDateTimeParts(new Date(item.date)).dayOfWeek === 5) {
        const timeMatch = item.title?.match(/(\d{1,2}:\d{2})/);
        candleLighting = timeMatch ? timeMatch[1] : "";
        candleDate = item.date || "";
      } else if (item.category === "havdalah") {
        const timeMatch = item.title?.match(/(\d{1,2}:\d{2})/);
        havdalah = timeMatch ? timeMatch[1] : "";
      } else if (item.category === "parashat") {
        parasha = normalizeParasha(item.hebrew || item.title || "");
      } else if (item.category === "holiday") {
        holidays.push({
          name: item.hebrew || item.title || "",
          date: item.date || "",
          type: 'holiday'
        });
      } else if (item.category === "fast") {
        const timeMatch = item.title?.match(/(\d{1,2}:\d{2})/);
        holidays.push({
          name: item.hebrew || item.title || "",
          date: item.date || "",
          time: timeMatch ? timeMatch[1] : undefined,
          type: 'fast'
        });
      } else if (item.category === "roshchodesh") {
        holidays.push({
          name: item.hebrew || item.title || "",
          date: item.date || "",
          type: 'rosh_chodesh'
        });
      }
    }

    return {
      shabbat: {
        candle_lighting_time: candleLighting,
        candle_lighting_date: candleDate,
        havdalah_time: havdalah,
        parasha: parasha,
      },
      holidays
    };
  } catch (error) {
    console.error("Error fetching Shabbat times:", error);
    return { shabbat: null, holidays: [] };
  }
}

// ========== EMAIL ==========
async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  try {
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    if (!resendApiKey) {
      console.log('RESEND_API_KEY not configured');
      return false;
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'בין השמשות <onboarding@resend.dev>',
        to: [to],
        subject,
        html,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Resend error:', errorText);
      return false;
    }

    console.log(`Email sent successfully to ${to}`);
    return true;
  } catch (error: any) {
    console.error('Error sending email:', error.message || error);
    return false;
  }
}

// ========== WHATSAPP (Meta Cloud API) ==========
async function sendWhatsApp(to: string, message: string): Promise<ChannelResult> {
  try {
    const phoneNumberId = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID');
    const accessToken = Deno.env.get('WHATSAPP_ACCESS_TOKEN');

    if (!phoneNumberId || !accessToken) {
      const error = 'Meta WhatsApp credentials not configured (WHATSAPP_PHONE_NUMBER_ID / WHATSAPP_ACCESS_TOKEN)';
      console.log(error);
      return { success: false, error };
    }

    let formattedPhone = to.replace(/[\s\-\+]/g, '');
    // Ensure phone starts with country code (no leading +)
    if (formattedPhone.startsWith('0')) {
      formattedPhone = '972' + formattedPhone.substring(1);
    }

    const response = await fetch(
      `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: formattedPhone,
          type: 'text',
          text: { body: message }
        }),
      }
    );

    if (!response.ok) {
      const errorData = await response.text();
      const error = `Meta WhatsApp error (${response.status}): ${errorData}`;
      console.error(error);
      return { success: false, error };
    }

    console.log(`WhatsApp sent successfully to ${to} via Meta API`);
    return { success: true, error: null };
  } catch (error: any) {
    const errorMessage = `Error sending WhatsApp: ${error?.message || error}`;
    console.error(errorMessage);
    return { success: false, error: errorMessage };
  }
}

// ========== SMS (Brevo - Twilio alternative) ==========
async function sendSMS(to: string, message: string): Promise<ChannelResult> {
  try {
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');
    const brevoKey = Deno.env.get('BREVO_API_KEY');
    if (!lovableApiKey || !brevoKey) {
      const error = 'Brevo SMS credentials not configured (LOVABLE_API_KEY / BREVO_API_KEY)';
      console.log(error);
      return { success: false, error };
    }

    // Brevo expects international format WITHOUT the leading "+"
    let formatted = to.replace(/[\s\-\+()]/g, '');
    if (formatted.startsWith('0')) formatted = '972' + formatted.substring(1);

    const res = await fetch('https://connector-gateway.lovable.dev/brevo/v3/transactionalSMS/sms', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'X-Connection-Api-Key': brevoKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender: 'BenShabat',
        recipient: formatted,
        content: message,
        type: 'transactional',
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      const error = `Brevo SMS error (${res.status}): ${errText}`;
      console.error(error);
      return { success: false, error };
    }
    console.log(`SMS sent successfully to ${formatted} via Brevo`);
    return { success: true, error: null };
  } catch (error: any) {
    const msg = `Error sending SMS: ${error?.message || error}`;
    console.error(msg);
    return { success: false, error: msg };
  }
}

// ========== TELEGRAM (Bot API) ==========
async function sendTelegram(chatId: string, message: string): Promise<ChannelResult> {
  try {
    const botToken = Deno.env.get('TELEGRAM_BOT_TOKEN');
    if (!botToken) {
      const error = 'TELEGRAM_BOT_TOKEN not configured';
      console.log(error);
      return { success: false, error };
    }

    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        disable_web_page_preview: false,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      const error = `Telegram error (${res.status}): ${JSON.stringify(data)}`;
      console.error(error);
      return { success: false, error };
    }
    console.log(`Telegram sent successfully to chat ${chatId}`);
    return { success: true, error: null };
  } catch (error: any) {
    const msg = `Error sending Telegram: ${error?.message || error}`;
    console.error(msg);
    return { success: false, error: msg };
  }
}


function base64UrlEncode(data: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < data.length; i++) {
    binary += String.fromCharCode(data[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

function base64UrlDecode(str: string): Uint8Array {
  const padding = '='.repeat((4 - str.length % 4) % 4);
  const base64 = (str + padding).replace(/-/g, '+').replace(/_/g, '/');
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

function toArrayBuffer(data: Uint8Array): ArrayBuffer {
  return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
}

async function createVapidJwt(
  endpoint: string,
  vapidPublicKey: string,
  vapidPrivateKey: string
): Promise<{ token: string; publicKey: string }> {
  const url = new URL(endpoint);
  const audience = `${url.protocol}//${url.host}`;
  
  const header = { typ: 'JWT', alg: 'ES256' };
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    aud: audience,
    exp: now + 12 * 60 * 60,
    sub: 'mailto:notifications@benhashmashot.app'
  };

  const headerB64 = base64UrlEncode(new TextEncoder().encode(JSON.stringify(header)));
  const payloadB64 = base64UrlEncode(new TextEncoder().encode(JSON.stringify(payload)));
  const unsignedToken = `${headerB64}.${payloadB64}`;

  const privateKeyBytes = base64UrlDecode(vapidPrivateKey);
  const publicKeyBytes = base64UrlDecode(vapidPublicKey);
  
  const jwk = {
    kty: 'EC',
    crv: 'P-256',
    x: base64UrlEncode(publicKeyBytes.slice(1, 33)),
    y: base64UrlEncode(publicKeyBytes.slice(33, 65)),
    d: base64UrlEncode(privateKeyBytes)
  };

  const cryptoKey = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    cryptoKey,
    new TextEncoder().encode(unsignedToken)
  );

  const signatureBytes = new Uint8Array(signature);
  const signatureB64 = base64UrlEncode(signatureBytes);

  return {
    token: `${unsignedToken}.${signatureB64}`,
    publicKey: vapidPublicKey
  };
}

async function hkdf(
  salt: Uint8Array,
  ikm: Uint8Array,
  info: Uint8Array,
  length: number
): Promise<Uint8Array> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(ikm),
    { name: 'HKDF' },
    false,
    ['deriveBits']
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: toArrayBuffer(salt),
      info: toArrayBuffer(info)
    },
    keyMaterial,
    length * 8
  );

  return new Uint8Array(bits);
}

function createInfo(type: string, context: Uint8Array): Uint8Array {
  const typeBytes = new TextEncoder().encode(`Content-Encoding: ${type}\0`);
  const result = new Uint8Array(typeBytes.length + 1 + context.length);
  result.set(typeBytes);
  result[typeBytes.length] = 0;
  if (context.length > 0) {
    result.set(context, typeBytes.length + 1);
  }
  return result;
}

async function encryptPayload(
  payload: string,
  p256dh: string,
  auth: string
): Promise<{ encrypted: Uint8Array; salt: Uint8Array; localPublicKey: Uint8Array }> {
  const payloadBytes = new TextEncoder().encode(payload);
  const userPublicKeyBytes = base64UrlDecode(p256dh);
  const authSecret = base64UrlDecode(auth);
  
  const localKeyPair = await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveBits']
  );
  const salt = crypto.getRandomValues(new Uint8Array(16));
  
  const localPublicKeyRaw = await crypto.subtle.exportKey('raw', localKeyPair.publicKey);
  const localPublicKey = new Uint8Array(localPublicKeyRaw);
  
  const userPublicKey = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(userPublicKeyBytes),
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    []
  );
  
  const sharedSecretBits = await crypto.subtle.deriveBits(
    { name: 'ECDH', public: userPublicKey },
    localKeyPair.privateKey,
    256
  );
  const sharedSecret = new Uint8Array(sharedSecretBits);
  
  const context = new Uint8Array(1 + 2 + 65 + 2 + 65);
  context[0] = 0;
  context[1] = 0; context[2] = 65;
  context.set(userPublicKeyBytes, 3);
  context[68] = 0; context[69] = 65;
  context.set(localPublicKey, 70);
  
  const ikm = await hkdf(authSecret, sharedSecret, new TextEncoder().encode('Content-Encoding: auth\0'), 32);
  
  const cekInfo = createInfo('aes128gcm', context);
  const nonceInfo = createInfo('nonce', context);
  
  const cek = await hkdf(salt, ikm, cekInfo, 16);
  const nonce = await hkdf(salt, ikm, nonceInfo, 12);
  
  const aesKey = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(cek),
    { name: 'AES-GCM' },
    false,
    ['encrypt']
  );
  
  const paddingLength = 2;
  const paddedPayload = new Uint8Array(payloadBytes.length + paddingLength);
  paddedPayload[0] = (paddingLength >> 8) & 0xff;
  paddedPayload[1] = paddingLength & 0xff;
  paddedPayload.set(payloadBytes, paddingLength);
  
  const encryptedBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(nonce) },
    aesKey,
    paddedPayload
  );
  
  return {
    encrypted: new Uint8Array(encryptedBuffer),
    salt,
    localPublicKey
  };
}

async function sendWebPush(
  subscription: PushSubscription,
  payload: string,
  vapidPublicKey: string,
  vapidPrivateKey: string
): Promise<boolean> {
  try {
    console.log(`Sending push to: ${subscription.endpoint.substring(0, 60)}...`);
    
    const vapid = await createVapidJwt(subscription.endpoint, vapidPublicKey, vapidPrivateKey);
    
    const { encrypted, salt, localPublicKey } = await encryptPayload(
      payload,
      subscription.p256dh,
      subscription.auth
    );
    
    const recordSize = 4096;
    const header = new Uint8Array(86);
    header.set(salt, 0);
    header[16] = (recordSize >> 24) & 0xff;
    header[17] = (recordSize >> 16) & 0xff;
    header[18] = (recordSize >> 8) & 0xff;
    header[19] = recordSize & 0xff;
    header[20] = 65;
    header.set(localPublicKey, 21);
    
    const body = new Uint8Array(header.length + encrypted.length);
    body.set(header);
    body.set(encrypted, header.length);
    
    const response = await fetch(subscription.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/octet-stream',
        'Content-Encoding': 'aes128gcm',
        'TTL': '86400',
        'Authorization': `vapid t=${vapid.token}, k=${vapid.publicKey}`,
        'Content-Length': body.length.toString()
      },
      body: body
    });

    if (response.ok || response.status === 201) {
      console.log('Push notification sent successfully');
      return true;
    }
    
    const errorText = await response.text();
    console.error(`Push failed with status ${response.status}: ${errorText}`);
    return false;
  } catch (error) {
    console.error('Error sending push notification:', error);
    return false;
  }
}

// ========== TIME AND DATE MATCHING ==========
function isTimeMatch(targetTime: string, currentHour: number, currentMinute: number): boolean {
  const timeParts = targetTime.split(':');
  const targetHour = parseInt(timeParts[0], 10);
  const targetMinute = parseInt(timeParts[1] || '0', 10);
  
  if (currentHour === targetHour && Math.abs(currentMinute - targetMinute) < 5) {
    return true;
  }
  return false;
}

// Check if today is Friday or the day before a Jewish holiday
function isFridayOrHolidayEve(currentDayOfWeek: number, holidays: HolidayInfo[], currentDate: Date): { isFriday: boolean; isHolidayEve: boolean; holidayName: string | null } {
  const isFriday = currentDayOfWeek === 5; // Friday
  
  // Check if today is the day before a holiday (holiday eve)
  const tomorrow = new Date(currentDate);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];
  
  let isHolidayEve = false;
  let holidayName: string | null = null;
  
  for (const holiday of holidays) {
    const holidayDate = holiday.date.split('T')[0];
    if (holidayDate === tomorrowStr && holiday.type === 'holiday') {
      isHolidayEve = true;
      holidayName = holiday.name;
      break;
    }
  }
  
  return { isFriday, isHolidayEve, holidayName };
}

// Calculate the target notification day based on days_before_shabbat setting
function getNotificationTargetDay(daysBeforeShabbat: number): number {
  // Friday is day 5, so if days_before_shabbat is 0, target is 5 (Friday)
  // If days_before_shabbat is 1, target is 4 (Thursday), etc.
  return 5 - daysBeforeShabbat;
}

function isBeforeShabbat(
  candleLightingDate: string,
  hoursBeforeShabbat: number,
  currentTime: Date
): boolean {
  try {
    const candleTime = new Date(candleLightingDate);
    const notificationTime = new Date(candleTime.getTime() - (hoursBeforeShabbat * 60 * 60 * 1000));
    
    const timeDiff = Math.abs(currentTime.getTime() - notificationTime.getTime());
    const fiveMinutes = 5 * 60 * 1000;
    
    return timeDiff <= fiveMinutes;
  } catch (error) {
    console.error('Error checking before Shabbat time:', error);
    return false;
  }
}

// ========== MESSAGE FORMATTING ==========
function formatHolidays(holidays: HolidayInfo[]): string {
  if (!holidays.length) return '';
  
  const lines: string[] = [];
  for (const h of holidays) {
    if (h.type === 'holiday') {
      lines.push(`🎉 ${h.name}`);
    } else if (h.type === 'fast') {
      lines.push(`🕯️ ${h.name}${h.time ? ` - סיום: ${h.time}` : ''}`);
    } else if (h.type === 'rosh_chodesh') {
      lines.push(`🌙 ${h.name}`);
    }
  }
  return lines.join('\n');
}

// SMS removed - using Meta WhatsApp Cloud API instead

function createWhatsAppMessage(shabbatTimes: ShabbatTimes | null, city: string, holidays: HolidayInfo[] = []): string {
  const holidayText = formatHolidays(holidays);
  
  if (shabbatTimes) {
    return `🕯️ *שבת שלום!* 🕯️\n\n📖 *פרשת ${shabbatTimes.parasha}*\n\n📅 *זמני שבת ל${city}:*\n🕯️ הדלקת נרות: ${shabbatTimes.candle_lighting_time}\n🌙 צאת שבת: ${shabbatTimes.havdalah_time}\n${holidayText ? `\n📆 *אירועים קרובים:*\n${holidayText}` : ''}\n\nשבת שלום ומבורך! ✨\n\n📱 ${APP_URL}`;
  }
  return `🕯️ שבת שלום! בדוק את זמני השבת: ${APP_URL}`;
}

// ========== WHATSAPP BOT REMINDERS (fixed recipients, no user account needed) ==========
interface BotReminderRow {
  id: string;
  phone: string;
  city: string;
  label: string | null;
  is_active: boolean;
  thursday_enabled: boolean;
  thursday_time: string;
  friday_enabled: boolean;
  friday_time: string;
  before_candles_enabled: boolean;
  minutes_before_candles: number;
  last_sent_thursday: string | null;
  last_sent_friday: string | null;
  last_sent_before_candles: string | null;
}

const SEND_WINDOW_MINUTES = 10;

function parseTimeToMinutes(value: string | null): number | null {
  if (!value) return null;
  const m = value.match(/^(\d{1,2}):(\d{2})/);
  if (!m) return null;
  return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
}

function isWithinWindow(targetMinutes: number | null, nowMinutes: number): boolean {
  if (targetMinutes === null) return false;
  const diff = nowMinutes - targetMinutes;
  return diff >= 0 && diff < SEND_WINDOW_MINUTES;
}

function sentRecently(timestamp: string | null, hours = 20): boolean {
  if (!timestamp) return false;
  return Date.now() - new Date(timestamp).getTime() < hours * 60 * 60 * 1000;
}

function createThursdayBotMessage(shabbat: ShabbatTimes | null, city: string): string {
  if (!shabbat) return `🕯️ מתכוננים לשבת! זמני השבת באפליקציה: ${APP_URL}`;
  return `🗓️ *מתכוננים לשבת*\n\n📖 פרשת ${shabbat.parasha}\n📍 ${city}\n🕯️ הדלקת נרות (שישי): ${shabbat.candle_lighting_time}\n🌙 צאת שבת: ${shabbat.havdalah_time}\n\nזמן טוב להתחיל בקניות ובהכנות 🛒\n\n📱 ${APP_URL}`;
}

function createBeforeCandlesBotMessage(shabbat: ShabbatTimes | null, city: string, minutes: number): string {
  if (!shabbat) return `⏰ עוד ${minutes} דקות הדלקת נרות. שבת שלום!`;
  return `⏰ *עוד ${minutes} דקות הדלקת נרות!*\n\n🕯️ שעת ההדלקה ב${city}: ${shabbat.candle_lighting_time}\n🌙 צאת שבת: ${shabbat.havdalah_time}\n📖 פרשת ${shabbat.parasha}\n\nשבת שלום ומבורך ✨`;
}

async function processBotReminders(
  supabase: any,
  nowMinutes: number,
  dayOfWeek: number,
  force?: 'thursday' | 'friday' | 'before_candles'
): Promise<{ sent: number; results: any[] }> {
  const results: any[] = [];
  let sent = 0;

  const { data: rows, error } = await supabase
    .from('whatsapp_bot_reminders')
    .select('*')
    .eq('is_active', true);

  if (error) {
    console.error('Error fetching whatsapp_bot_reminders:', error);
    return { sent, results };
  }

  for (const row of (rows || []) as BotReminderRow[]) {
    const { shabbat } = await getShabbatAndHolidayTimes(row.city || 'Jerusalem');

    const tasks: Array<{ kind: 'thursday' | 'friday' | 'before_candles'; message: string; column: string }> = [];

    // Thursday preparation reminder
    const thursdayDue = force === 'thursday' ||
      (row.thursday_enabled && dayOfWeek === 4 &&
        isWithinWindow(parseTimeToMinutes(row.thursday_time), nowMinutes) &&
        !sentRecently(row.last_sent_thursday));
    if (thursdayDue) {
      tasks.push({
        kind: 'thursday',
        message: createThursdayBotMessage(shabbat, row.city),
        column: 'last_sent_thursday',
      });
    }

    // Friday morning reminder
    const fridayDue = force === 'friday' ||
      (row.friday_enabled && dayOfWeek === 5 &&
        isWithinWindow(parseTimeToMinutes(row.friday_time), nowMinutes) &&
        !sentRecently(row.last_sent_friday));
    if (fridayDue) {
      tasks.push({
        kind: 'friday',
        message: createWhatsAppMessage(shabbat, row.city, []),
        column: 'last_sent_friday',
      });
    }

    // Shortly before candle lighting
    let beforeCandlesDue = force === 'before_candles';
    if (!beforeCandlesDue && row.before_candles_enabled && shabbat?.candle_lighting_date && !sentRecently(row.last_sent_before_candles, 12)) {
      const candleTs = new Date(shabbat.candle_lighting_date).getTime();
      if (!isNaN(candleTs)) {
        const minutesUntil = (candleTs - Date.now()) / 60000;
        const target = row.minutes_before_candles ?? 30;
        beforeCandlesDue = minutesUntil > 0 && minutesUntil <= target && minutesUntil > target - SEND_WINDOW_MINUTES;
      }
    }
    if (beforeCandlesDue) {
      tasks.push({
        kind: 'before_candles',
        message: createBeforeCandlesBotMessage(shabbat, row.city, row.minutes_before_candles ?? 30),
        column: 'last_sent_before_candles',
      });
    }

    for (const task of tasks) {
      const result = await sendWhatsApp(row.phone, task.message);
      if (result.success) {
        sent++;
        await supabase
          .from('whatsapp_bot_reminders')
          .update({ [task.column]: new Date().toISOString() })
          .eq('id', row.id);
      }
      results.push({ phone: row.phone, kind: task.kind, success: result.success, error: result.error });
      console.log(`Bot reminder [${task.kind}] to ${row.phone}: ${result.success ? 'sent' : `failed - ${result.error}`}`);
    }
  }

  return { sent, results };
}


function createPushPayload(shabbatTimes: ShabbatTimes | null, city: string, notificationType: 'morning' | 'shabbat', hoursBeforeShabbat: number = 2): string {
  if (notificationType === 'morning') {
    return JSON.stringify({
      title: `🕯️ פרשת ${shabbatTimes?.parasha || 'השבוע'}`,
      body: shabbatTimes 
        ? `הדלקת נרות: ${shabbatTimes.candle_lighting_time} | הבדלה: ${shabbatTimes.havdalah_time}`
        : 'בדוק את זמני השבת באפליקציה',
      icon: '/icon-512.png',
      badge: '/icon-512.png',
      data: { url: APP_URL }
    });
  }
  
  return JSON.stringify({
    title: `⏰ שבת נכנסת בעוד ${hoursBeforeShabbat} שעות!`,
    body: shabbatTimes 
      ? `הדלקת נרות: ${shabbatTimes.candle_lighting_time} | ${city}`
      : 'בדוק את זמני השבת',
    icon: '/icon-512.png',
    badge: '/icon-512.png',
    data: { url: APP_URL }
  });
}

function createEmailHtml(shabbatTimes: ShabbatTimes | null, city: string, notificationType: 'morning' | 'shabbat', hoursBeforeShabbat = 2, holidays: HolidayInfo[] = []): string {
  return createShabbatEmailHtml(shabbatTimes, city, notificationType === 'morning' ? 'weekly' : 'reminder', hoursBeforeShabbat * 60, holidays);
}

// ========== MAIN HANDLER ==========
serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY');
    const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY');

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    let body: any = {};
    try {
      body = await req.json();
    } catch {
      // No body or invalid JSON - that's fine for scheduled calls
    }

    console.log('Request body:', JSON.stringify(body));

    // Handle test request for a fixed-recipient WhatsApp bot reminder
    if (body.test && body.testType === 'bot_reminder') {
      const authHeader = req.headers.get('Authorization');
      if (!authHeader) {
        return new Response(
          JSON.stringify({ error: 'Authorization header required for test' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      const { data: { user: botUser }, error: botAuthErr } = await supabase.auth.getUser(authHeader.replace('Bearer ', ''));
      if (botAuthErr || !botUser) {
        return new Response(JSON.stringify({ error: 'Invalid token' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }
      const { data: botIsAdmin } = await supabase.rpc('has_role', { _user_id: botUser.id, _role: 'admin' });
      if (botIsAdmin !== true) {
        return new Response(JSON.stringify({ error: 'Forbidden' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }
      const kind = (body.kind as 'thursday' | 'friday' | 'before_candles') || 'friday';
      const testResult = await processBotReminders(supabase, 0, -1, kind);
      return new Response(
        JSON.stringify({ success: testResult.sent > 0, ...testResult }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Handle test request for Shabbat notification

    if (body.test && body.testType === 'shabbat') {
      const authHeader = req.headers.get('Authorization');
      if (!authHeader) {
        return new Response(
          JSON.stringify({ error: 'Authorization header required for test' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const token = authHeader.replace('Bearer ', '');
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);
      
      if (authError || !user) {
        return new Response(
          JSON.stringify({ error: 'Invalid token' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const city = body.city || 'Jerusalem';
      const { shabbat: shabbatTimes, holidays } = await getShabbatAndHolidayTimes(city);
      
      const { data: prefs } = await supabase
        .from('notification_preferences')
        .select('hours_before_shabbat, email, email_enabled, push_enabled, sms_enabled, whatsapp_enabled, phone')
        .eq('user_id', user.id)
        .single();
      
      const hoursBeforeShabbat = prefs?.hours_before_shabbat || 2;
      let emailSent = false;
      let pushSent = 0;
      let smsSent = false;
      let whatsappSent = false;
      let smsError: string | null = null;
      let whatsappError: string | null = null;
      
      // Send test email if enabled
      if (prefs?.email_enabled && prefs?.email) {
        const emailHtml = createEmailHtml(shabbatTimes, city, 'shabbat', hoursBeforeShabbat, holidays);
        const subject = `⏰ בדיקה - שבת נכנסת בעוד ${hoursBeforeShabbat} שעות!`;
        emailSent = await sendEmail(prefs.email, subject, emailHtml);
      }

      // Send test push if enabled
      if (prefs?.push_enabled && vapidPublicKey && vapidPrivateKey) {
        const { data: subscriptions } = await supabase
          .from('push_subscriptions')
          .select('*')
          .eq('user_id', user.id);
        
        if (subscriptions?.length) {
          const payload = createPushPayload(shabbatTimes, city, 'shabbat', hoursBeforeShabbat);
          for (const sub of subscriptions) {
            const success = await sendWebPush(sub, payload, vapidPublicKey, vapidPrivateKey);
            if (success) pushSent++;
          }
        }
      }

      // SMS via Brevo
      if (prefs?.sms_enabled && prefs?.phone) {
        const message = createWhatsAppMessage(shabbatTimes, city, holidays);
        const smsResult = await sendSMS(prefs.phone, message);
        smsSent = smsResult.success;
        smsError = smsResult.error;
      }

      // Send test WhatsApp if enabled
      if (prefs?.whatsapp_enabled && prefs?.phone) {
        const message = createWhatsAppMessage(shabbatTimes, city, holidays);
        const whatsappResult = await sendWhatsApp(prefs.phone, message);
        whatsappSent = whatsappResult.success;
        whatsappError = whatsappResult.error;
      }

      await supabase.from('notification_history').insert({
        user_id: user.id,
        notification_type: 'shabbat_reminder_test',
        message: `התראת שבת - בדיקה | Email: ${emailSent} | Push: ${pushSent} | SMS: ${smsSent}${smsError ? ` (${smsError.slice(0, 120)})` : ''} | WhatsApp: ${whatsappSent}${whatsappError ? ` (${whatsappError.slice(0, 120)})` : ''}`,
        status: (emailSent || pushSent > 0 || smsSent || whatsappSent) ? 'sent' : 'failed'
      });

      return new Response(
        JSON.stringify({ success: true, emailSent, pushSent, smsSent, whatsappSent, smsError, whatsappError, message: 'Test Shabbat notification sent' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Handle test request for scheduled reminder
    if (body.test && body.testType === 'scheduled') {
      const authHeader = req.headers.get('Authorization');
      if (!authHeader) {
        return new Response(
          JSON.stringify({ error: 'Authorization header required for test' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const token = authHeader.replace('Bearer ', '');
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);
      
      if (authError || !user) {
        return new Response(
          JSON.stringify({ error: 'Invalid token' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const city = body.city || 'Jerusalem';
      const { shabbat: shabbatTimes, holidays } = await getShabbatAndHolidayTimes(city);
      
      const { data: prefs } = await supabase
        .from('notification_preferences')
        .select('days_before_shabbat, shabbat_reminder_time, push_enabled, email_enabled, email, sms_enabled, whatsapp_enabled, phone')
        .eq('user_id', user.id)
        .single();
      
      const daysBeforeShabbat = prefs?.days_before_shabbat ?? 0;
      const dayNames = ['באותו יום (יום שישי)', 'יום לפני (יום חמישי)', 'יומיים לפני (יום רביעי)', '3 ימים לפני (יום שלישי)'];
      const dayName = dayNames[daysBeforeShabbat] || dayNames[0];
      const reminderTime = prefs?.shabbat_reminder_time || '12:00';

      let emailSent = false;
      let pushSent = 0;
      let smsSent = false;
      let whatsappSent = false;
      let smsError: string | null = null;
      let whatsappError: string | null = null;

      // Send Email if enabled
      if (prefs?.email_enabled && prefs?.email) {
        const emailHtml = createEmailHtml(shabbatTimes, city, 'morning', 0, holidays);
        const subject = `📅 בדיקת תזכורת מתוזמנת - זמני שבת`;
        emailSent = await sendEmail(prefs.email, subject, emailHtml);
      }

      // Send Push if enabled
      if (prefs?.push_enabled && vapidPublicKey && vapidPrivateKey) {
        const { data: subscriptions } = await supabase
          .from('push_subscriptions')
          .select('*')
          .eq('user_id', user.id);
        
        if (subscriptions?.length) {
          const payload = createPushPayload(shabbatTimes, city, 'morning');
          for (const sub of subscriptions) {
            const success = await sendWebPush(sub, payload, vapidPublicKey, vapidPrivateKey);
            if (success) pushSent++;
          }
        }
      }

      // SMS via Brevo
      if (prefs?.sms_enabled && prefs?.phone) {
        const message = createWhatsAppMessage(shabbatTimes, city, holidays);
        const smsResult = await sendSMS(prefs.phone, message);
        smsSent = smsResult.success;
        smsError = smsResult.error;
      }

      // Send WhatsApp if enabled
      if (prefs?.whatsapp_enabled && prefs?.phone) {
        const message = createWhatsAppMessage(shabbatTimes, city, holidays);
        const whatsappResult = await sendWhatsApp(prefs.phone, message);
        whatsappSent = whatsappResult.success;
        whatsappError = whatsappResult.error;
      }

      await supabase.from('notification_history').insert({
        user_id: user.id,
        notification_type: 'scheduled_reminder_test',
        message: `בדיקת תזכורת מתוזמנת - ${dayName} בשעה ${reminderTime} | Email: ${emailSent} | Push: ${pushSent} | SMS: ${smsSent}${smsError ? ` (${smsError.slice(0, 120)})` : ''} | WhatsApp: ${whatsappSent}${whatsappError ? ` (${whatsappError.slice(0, 120)})` : ''}`,
        status: (emailSent || pushSent > 0 || smsSent || whatsappSent) ? 'sent' : 'failed'
      });

      return new Response(
        JSON.stringify({ 
          success: true, 
          emailSent,
          pushSent,
          smsSent,
          whatsappSent,
          smsError,
          whatsappError,
          settings: {
            daysBeforeShabbat,
            dayName,
            reminderTime,
            emailEnabled: prefs?.email_enabled,
            pushEnabled: prefs?.push_enabled,
            smsEnabled: prefs?.sms_enabled,
            whatsappEnabled: prefs?.whatsapp_enabled
          },
          message: 'Test scheduled reminder sent' 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    // ========== AUTOMATED SCHEDULED NOTIFICATIONS ==========
    const now = new Date();
    const israelParts = getIsraelDateTimeParts(now);
    const currentHour = israelParts.hour;
    const currentMinute = israelParts.minute;
    const currentDayOfWeek = israelParts.dayOfWeek;
    const israelTime = new Date(`${israelParts.dateKey}T12:00:00Z`);
    
    console.log(`Running scheduled push check at ${now.toISOString()} (Asia/Jerusalem ${israelParts.dateKey})`);
    console.log(`Israel time: ${currentHour}:${currentMinute.toString().padStart(2, '0')}, Day: ${currentDayOfWeek}`);

    // Fetch upcoming holidays for date detection (using Jerusalem as default)
    const { holidays: upcomingHolidays } = await getShabbatAndHolidayTimes('Jerusalem');
    const { isFriday, isHolidayEve, holidayName } = isFridayOrHolidayEve(currentDayOfWeek, upcomingHolidays, israelTime);
    
    console.log(`Date check - Is Friday: ${isFriday}, Is Holiday Eve: ${isHolidayEve}${holidayName ? ` (${holidayName})` : ''}`);

    // ===== Fixed-recipient WhatsApp bot reminders (independent of user accounts) =====
    const botReminders = await processBotReminders(
      supabase,
      currentHour * 60 + currentMinute,
      currentDayOfWeek
    );
    console.log(`Bot reminders sent: ${botReminders.sent}`);


    // Get all users with any notification enabled (including per-channel frequency fields)
    const { data: preferences, error: prefError } = await supabase
      .from('notification_preferences')
      .select('*');

    if (prefError) {
      console.error('Error fetching preferences:', prefError);
      throw prefError;
    }

    // Filter to users with at least one notification channel enabled
    const activePrefs = (preferences || []).filter((p: any) =>
      p.email_enabled || p.push_enabled || p.sms_enabled || p.whatsapp_enabled || p.telegram_enabled
    );

    console.log(`Found ${activePrefs.length} users with notifications enabled`);

    if (!activePrefs.length) {
      return new Response(
        JSON.stringify({ success: true, sent: botReminders.sent, botReminders, message: 'No users with notifications enabled' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get user profiles for city info
    const userIds = activePrefs.map(p => p.user_id);
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, city, phone')
      .in('id', userIds);

    const profileMap = new Map<string, Profile>();
    for (const profile of profiles || []) {
      profileMap.set(profile.id, profile);
    }

    // Get push subscriptions for all users with push enabled
    const pushEnabledUserIds = activePrefs.filter(p => p.push_enabled).map(p => p.user_id);
    const { data: allSubscriptions } = await supabase
      .from('push_subscriptions')
      .select('*')
      .in('user_id', pushEnabledUserIds);

    const subscriptionMap = new Map<string, PushSubscription[]>();
    for (const sub of allSubscriptions || []) {
      const existing = subscriptionMap.get(sub.user_id) || [];
      existing.push(sub);
      subscriptionMap.set(sub.user_id, existing);
    }

    let totalEmailsSent = 0;
    let totalPushSent = 0;
    let totalSMSSent = 0;
    let totalWhatsAppSent = 0;
    let totalTelegramSent = 0;

    const usersToNotifyMorning: string[] = [];
    const usersToNotifyShabbat: string[] = [];
    const usersToNotifyScheduled: string[] = [];
    // Independent per-channel scheduling buckets
    const whatsappToNotify: string[] = [];
    const smsToNotify: string[] = [];
    const telegramToNotify: string[] = [];

    // Generic helper: should we send to a channel right now?
    function shouldSendChannel(
      frequency: string,
      morningTime: string,
      daysBefore: number,
      reminderTime: string,
    ): boolean {
      const targetDay = getNotificationTargetDay(daysBefore);
      const isRelevant = currentDayOfWeek === targetDay || isHolidayEve;
      if (frequency === 'daily') {
        return isTimeMatch(morningTime, currentHour, currentMinute);
      }
      if (frequency === 'weekly') {
        return isRelevant && isTimeMatch(reminderTime, currentHour, currentMinute);
      }
      if (frequency === 'holidays_only') {
        return isHolidayEve && isTimeMatch(reminderTime, currentHour, currentMinute);
      }
      return false;
    }

    const emailJobs = new Map<string, ShabbatEmailJob>();

    // Check each user's preferences
    for (const pref of activePrefs) {
      const userCity = profileMap.get(pref.user_id)?.city || 'Jerusalem';
      const userPhone = pref.phone || profileMap.get(pref.user_id)?.phone;

      if (pref.email_enabled && pref.email) {
        const { shabbat, holidays } = await getShabbatAndHolidayTimes(userCity);
        if (shabbat?.candle_lighting_date) {
          const weekKey = getShabbatWeekKey(shabbat.candle_lighting_date, now);
          const baseJob = {
            userId: pref.user_id, email: pref.email, weekKey, city: userCity,
            shabbatTimes: shabbat, holidays, remainingMinutes: 120,
          };
          // Shabbat mail is weekly regardless of legacy generic/daily settings.
          // The requested morning time is used only if it is actually a morning hour.
          const configuredMorning = pref.email_morning_time || '08:00';
          const morningHour = Number(configuredMorning.split(':')[0]);
          const morningTime = morningHour >= 0 && morningHour < 12 ? configuredMorning : '08:00';
          if (weekKey === israelParts.dateKey && shouldSendWeeklyEmail({ now, frequency: 'weekly', morningTime, isHolidayEve: false })) {
            addShabbatEmailJob(emailJobs, { ...baseJob, type: 'weekly' });
          }
          const reminder = getReminderTiming(shabbat.candle_lighting_date, 2, now);
          if (reminder.due && getIsraelDateTimeParts(new Date(shabbat.candle_lighting_date)).dayOfWeek === 5) {
            addShabbatEmailJob(emailJobs, {
              ...baseJob, type: 'reminder', remainingMinutes: reminder.remainingMinutes,
            });
          }
        }
      }
      
      // Calculate target day for this user (for email/push)
      const daysBeforeShabbat = pref.days_before_shabbat ?? 0;
      const targetDay = getNotificationTargetDay(daysBeforeShabbat);
      const isRelevantDay = currentDayOfWeek === targetDay || isHolidayEve;

      // Check morning notification time — ONLY on relevant days (target day or holiday eve)
      if (pref.morning_time && isRelevantDay) {
        const timeMatches = isTimeMatch(pref.morning_time, currentHour, currentMinute);
        if (timeMatches) {
          usersToNotifyMorning.push(pref.user_id);
        }
      }

      // Check scheduled reminder (X days before Shabbat/holiday at specific time)
      const shabbatReminderTime = pref.shabbat_reminder_time || '12:00';
      
      if (isRelevantDay) {
        const timeMatches = isTimeMatch(shabbatReminderTime, currentHour, currentMinute);
        if (timeMatches) {
          usersToNotifyScheduled.push(pref.user_id);
          console.log(`User ${pref.user_id} scheduled for notification (Day: ${currentDayOfWeek}, Holiday Eve: ${isHolidayEve})`);
        }
      }

      // Check hours before Shabbat/holiday notification (on Friday OR holiday eve)
      if ((isFriday || isHolidayEve) && pref.hours_before_shabbat && pref.hours_before_shabbat > 0) {
        const { shabbat } = await getShabbatAndHolidayTimes(userCity);
        if (shabbat?.candle_lighting_date) {
          const shouldNotify = isBeforeShabbat(
            shabbat.candle_lighting_date,
            pref.hours_before_shabbat,
            now
          );
          if (shouldNotify) {
            usersToNotifyShabbat.push(pref.user_id);
          }
        }
      }

      // ===== Independent per-channel scheduling (WhatsApp / SMS / Telegram) =====
      if (pref.whatsapp_enabled && userPhone) {
        if (shouldSendChannel(
          pref.whatsapp_frequency || 'weekly',
          pref.whatsapp_morning_time || '08:00',
          pref.whatsapp_days_before_shabbat ?? 0,
          pref.whatsapp_reminder_time || '12:00',
        )) {
          whatsappToNotify.push(pref.user_id);
        }
      }

      if (pref.sms_enabled && userPhone) {
        if (shouldSendChannel(
          pref.sms_frequency || 'weekly',
          pref.sms_morning_time || '08:00',
          pref.sms_days_before_shabbat ?? 0,
          pref.sms_reminder_time || '12:00',
        )) {
          smsToNotify.push(pref.user_id);
        }
      }

      if (pref.telegram_enabled && pref.telegram_chat_id) {
        if (shouldSendChannel(
          pref.telegram_frequency || 'weekly',
          pref.telegram_morning_time || '08:00',
          pref.telegram_days_before_shabbat ?? 0,
          pref.telegram_reminder_time || '12:00',
        )) {
          telegramToNotify.push(pref.user_id);
        }
      }
    }

    console.log(`Users to notify - Morning: ${usersToNotifyMorning.length}, Shabbat: ${usersToNotifyShabbat.length}, Scheduled: ${usersToNotifyScheduled.length}`);

    // Helper function to send to all channels
    async function sendToAllChannels(
      userId: string,
      pref: NotificationPreference,
      shabbatTimes: ShabbatTimes | null,
      holidays: HolidayInfo[],
      notificationType: 'morning' | 'shabbat',
      hoursBeforeShabbat: number = 2
    ) {
      const userCity = profileMap.get(userId)?.city || 'Jerusalem';
      const userPhone = pref.phone || profileMap.get(userId)?.phone;
      let emailSent = false;
      let pushSent = 0;
      let smsSent = false;
      let whatsappSent = false;
      let smsError: string | null = null;
      let whatsappError: string | null = null;

      // Scheduled emails are dispatched once from the independent emailJobs map.

      // Web Push
      if (pref.push_enabled && vapidPublicKey && vapidPrivateKey) {
        const subscriptions = subscriptionMap.get(userId) || [];
        if (subscriptions.length > 0) {
          const payload = createPushPayload(shabbatTimes, userCity, notificationType, hoursBeforeShabbat);
          for (const sub of subscriptions) {
            const success = await sendWebPush(sub, payload, vapidPublicKey, vapidPrivateKey);
            if (success) {
              pushSent++;
              totalPushSent++;
            }
          }
        }
      }

      // SMS removed - no longer supported

      // WhatsApp is now sent independently via its own scheduling — skip here to avoid duplicates
      // (Handled below in the dedicated whatsappToNotify loop)

      const attemptedAnyChannel =
        Boolean(pref.email_enabled && pref.email) ||
        Boolean(pref.push_enabled) ||
        Boolean(pref.sms_enabled && userPhone) ||
        Boolean(pref.whatsapp_enabled && userPhone);

      if (attemptedAnyChannel) {
        const smsErrorSuffix = smsError ? ` (${smsError.slice(0, 120)})` : '';
        const whatsappErrorSuffix = whatsappError ? ` (${whatsappError.slice(0, 120)})` : '';

        await supabase.from('notification_history').insert({
          user_id: userId,
          notification_type: `${notificationType}_auto`,
          message: `Email: ${emailSent} | Push: ${pushSent} | SMS: ${smsSent}${smsErrorSuffix} | WhatsApp: ${whatsappSent}${whatsappErrorSuffix}`,
          status: (emailSent || pushSent > 0 || smsSent || whatsappSent) ? 'sent' : 'failed'
        });
      }
    }

    // Deduplicated by normalized recipient + Friday date + weekly/reminder type.
    for (const job of emailJobs.values()) {
      const result = await deliverShabbatEmail(job, {
        claim: async (key, delivery) => {
          const { data, error } = await supabase.rpc('claim_shabbat_email', {
            p_idempotency_key: key, p_user_id: delivery.userId,
            p_recipient_email: delivery.email, p_email_type: delivery.type,
            p_week_key: delivery.weekKey,
          });
          if (error) throw error;
          return data;
        },
        send: async (key, delivery) => {
          const resendApiKey = Deno.env.get('RESEND_API_KEY');
          if (!resendApiKey) throw new Error('RESEND_API_KEY not configured');
          const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${resendApiKey}`, 'Content-Type': 'application/json',
              'Idempotency-Key': key,
            },
            body: JSON.stringify({
              from: 'בין השמשות <onboarding@resend.dev>', to: [normalizeEmail(delivery.email)],
              subject: createShabbatEmailSubject(delivery.type, delivery.shabbatTimes?.parasha || '', delivery.remainingMinutes),
              html: createShabbatEmailHtml(delivery.shabbatTimes, delivery.city, delivery.type, delivery.remainingMinutes, delivery.holidays),
            }),
          });
          if (!response.ok) throw new Error(`Resend error ${response.status}`);
          const payload = await response.json();
          return typeof payload.id === 'string' ? payload.id : null;
        },
        markSent: async (id, providerId) => {
          const { error } = await supabase.from('shabbat_email_deliveries').update({
            status: 'sent', sent_at: new Date().toISOString(), provider_message_id: providerId,
          }).eq('id', id);
          if (error) throw error;
        },
        markFailed: async (id, message) => {
          const { error } = await supabase.from('shabbat_email_deliveries').update({
            status: 'failed', error_message: message,
          }).eq('id', id);
          if (error) throw error;
        },
      });
      if (result === 'sent') totalEmailsSent++;
      console.log(`Shabbat email ${job.type}, week ${job.weekKey}: ${result}`);
    }

    // Send morning notifications
    for (const userId of usersToNotifyMorning) {
      const pref = activePrefs.find(p => p.user_id === userId);
      if (!pref) continue;
      
      const userCity = profileMap.get(userId)?.city || 'Jerusalem';
      const { shabbat, holidays } = await getShabbatAndHolidayTimes(userCity);
      
      await sendToAllChannels(userId, pref as NotificationPreference, shabbat, holidays, 'morning');
    }

    // Send scheduled reminder notifications
    for (const userId of usersToNotifyScheduled) {
      const pref = activePrefs.find(p => p.user_id === userId);
      if (!pref) continue;
      
      const userCity = profileMap.get(userId)?.city || 'Jerusalem';
      const { shabbat, holidays } = await getShabbatAndHolidayTimes(userCity);
      
      await sendToAllChannels(userId, pref as NotificationPreference, shabbat, holidays, 'morning');
    }

    // Send hours-before-Shabbat notifications
    for (const userId of usersToNotifyShabbat) {
      const pref = activePrefs.find(p => p.user_id === userId);
      if (!pref) continue;
      
      const userCity = profileMap.get(userId)?.city || 'Jerusalem';
      const { shabbat, holidays } = await getShabbatAndHolidayTimes(userCity);
      const hoursBeforeShabbat = pref.hours_before_shabbat || 2;
      
      await sendToAllChannels(userId, pref as NotificationPreference, shabbat, holidays, 'shabbat', hoursBeforeShabbat);
    }

    // ===== Send INDEPENDENT WhatsApp notifications (separate from email/push) =====
    for (const userId of whatsappToNotify) {
      const pref = activePrefs.find(p => p.user_id === userId);
      if (!pref) continue;

      const userCity = profileMap.get(userId)?.city || 'Jerusalem';
      const userPhone = pref.phone || profileMap.get(userId)?.phone;
      if (!userPhone) continue;

      const { shabbat, holidays } = await getShabbatAndHolidayTimes(userCity);
      const message = createWhatsAppMessage(shabbat, userCity, holidays);
      const whatsappResult = await sendWhatsApp(userPhone, message);

      if (whatsappResult.success) totalWhatsAppSent++;

      const errSuffix = whatsappResult.error ? ` (${whatsappResult.error.slice(0, 120)})` : '';
      await supabase.from('notification_history').insert({
        user_id: userId,
        notification_type: `whatsapp_${pref.whatsapp_frequency || 'weekly'}`,
        message: `WhatsApp: ${whatsappResult.success}${errSuffix}`,
        status: whatsappResult.success ? 'sent' : 'failed',
      });
    }

    // ===== Send INDEPENDENT SMS notifications =====
    for (const userId of smsToNotify) {
      const pref = activePrefs.find(p => p.user_id === userId);
      if (!pref) continue;
      const userCity = profileMap.get(userId)?.city || 'Jerusalem';
      const userPhone = pref.phone || profileMap.get(userId)?.phone;
      if (!userPhone) continue;
      const { shabbat, holidays } = await getShabbatAndHolidayTimes(userCity);
      // Use the same WhatsApp-style text body for SMS (concise + Hebrew)
      const message = createWhatsAppMessage(shabbat, userCity, holidays);
      const result = await sendSMS(userPhone, message);
      if (result.success) totalSMSSent++;
      const errSuffix = result.error ? ` (${result.error.slice(0, 120)})` : '';
      await supabase.from('notification_history').insert({
        user_id: userId,
        notification_type: `sms_${pref.sms_frequency || 'weekly'}`,
        message: `SMS: ${result.success}${errSuffix}`,
        status: result.success ? 'sent' : 'failed',
      });
    }

    // ===== Send INDEPENDENT Telegram notifications =====
    for (const userId of telegramToNotify) {
      const pref = activePrefs.find(p => p.user_id === userId);
      if (!pref) continue;
      if (!pref.telegram_chat_id) continue;
      const userCity = profileMap.get(userId)?.city || 'Jerusalem';
      const { shabbat, holidays } = await getShabbatAndHolidayTimes(userCity);
      const message = createWhatsAppMessage(shabbat, userCity, holidays);
      const result = await sendTelegram(pref.telegram_chat_id, message);
      if (result.success) totalTelegramSent++;
      const errSuffix = result.error ? ` (${result.error.slice(0, 120)})` : '';
      await supabase.from('notification_history').insert({
        user_id: userId,
        notification_type: `telegram_${pref.telegram_frequency || 'weekly'}`,
        message: `Telegram: ${result.success}${errSuffix}`,
        status: result.success ? 'sent' : 'failed',
      });
    }

    const totalSent = totalEmailsSent + totalPushSent + totalSMSSent + totalWhatsAppSent + totalTelegramSent;
    console.log(`Total sent: ${totalSent} (Email: ${totalEmailsSent}, Push: ${totalPushSent}, SMS: ${totalSMSSent}, WhatsApp: ${totalWhatsAppSent}, Telegram: ${totalTelegramSent})`);

    return new Response(
      JSON.stringify({
        success: true,
        sent: totalSent,
        breakdown: {
          email: totalEmailsSent,
          push: totalPushSent,
          sms: totalSMSSent,
          whatsapp: totalWhatsAppSent,
          telegram: totalTelegramSent,
        },
        usersNotified: {
          morning: usersToNotifyMorning.length,
          scheduled: usersToNotifyScheduled.length,
          shabbat: usersToNotifyShabbat.length,
          sms: smsToNotify.length,
          whatsapp: whatsappToNotify.length,
          telegram: telegramToNotify.length,
        },
        botReminders: {
          sent: botReminders.sent,
          results: botReminders.results,

        },
        message: `Sent ${totalSent} notifications`,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Error in scheduled-push:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

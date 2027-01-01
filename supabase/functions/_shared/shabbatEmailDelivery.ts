import { buildShabbatEmailIdempotencyKey, type ShabbatEmailJob } from './shabbatEmail.ts';

export interface ShabbatEmailDeliveryStore {
  claim(key: string, job: ShabbatEmailJob): Promise<string | null>;
  send(key: string, job: ShabbatEmailJob): Promise<string | null>;
  markSent(id: string, providerId: string | null): Promise<void>;
  markFailed(id: string, message: string): Promise<void>;
}

/** A database claim is required before calling the mail provider. Fail closed. */
export async function deliverShabbatEmail(
  job: ShabbatEmailJob,
  store: ShabbatEmailDeliveryStore,
): Promise<'sent' | 'duplicate' | 'failed'> {
  const key = buildShabbatEmailIdempotencyKey(job.type, job.weekKey, job.email);
  const id = await store.claim(key, job);
  if (!id) return 'duplicate';
  let providerId: string | null;
  try {
    providerId = await store.send(key, job);
  } catch (error) {
    await store.markFailed(id, error instanceof Error ? error.message : 'Email provider failed');
    return 'failed';
  }
  // Never mark a provider-accepted email failed when the database update fails.
  // Its claim remains locked; recovery uses the same provider idempotency key.
  await store.markSent(id, providerId);
  return 'sent';
}

import 'server-only';

/** A number from the settings, or the usual one if there is none that makes sense. */
function setting(name: string, usual: number): number {
  const value = process.env[name]?.trim();
  return value && /^\d+$/.test(value) ? Number(value) : usual;
}

/**
 * What all visitors together may use, in the last 24 hours and in the last 30 days, so that
 * the site can be open to everybody on small plans.
 *
 * Calls and code checks share LiveKit's credit for models. The free plan has $2.50 a month:
 * a minute costs about $0.042 and a check $0.005, so these two need about $2.20 at the most.
 * The text chat is paid from the OpenAI account.
 */
export const SITE_LIMITS = {
  VOICE: {
    day: setting('VOICE_MINUTES_PER_DAY', 5),
    month: setting('VOICE_MINUTES_PER_MONTH', 40),
  },
  REVIEW: { day: 10, month: 100 },
  CHAT: { day: 300, month: 3000 },
};

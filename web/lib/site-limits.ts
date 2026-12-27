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
 * Calls and code checks share LiveKit's credit for models: a minute costs about $0.042 and a
 * check $0.005. So these need about $0.60 in 30 days at the most. The whole $2.50 a month of the
 * free plan is enough for 5 and 40 minutes, and 10 and 100 checks. 0 turns calls off, and
 * everybody gets the text chat. That one is paid from the OpenAI account.
 */
export const SITE_LIMITS = {
  VOICE: {
    day: setting('VOICE_MINUTES_PER_DAY', 2),
    month: setting('VOICE_MINUTES_PER_MONTH', 10),
  },
  REVIEW: { day: setting('CODE_CHECKS_PER_DAY', 4), month: setting('CODE_CHECKS_PER_MONTH', 40) },
  CHAT: { day: 300, month: 3000 },
};

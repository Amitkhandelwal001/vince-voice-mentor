import 'server-only';

// Which services have their keys. The pages ask this without loading the services.

/** For calls: without these keys the call button is off. */
export const isVoiceReady = () =>
  Boolean(process.env.LIVEKIT_URL && process.env.LIVEKIT_API_KEY && process.env.LIVEKIT_API_SECRET);

/** For the text chat, when the voice minutes are used up. */
export const isChatReady = () => Boolean(process.env.OPENAI_API_KEY);

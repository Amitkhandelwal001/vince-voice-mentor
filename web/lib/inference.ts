import { AccessToken } from 'livekit-server-sdk';
import 'server-only';

const GATEWAY = process.env.LIVEKIT_INFERENCE_URL || 'https://agent-gateway.livekit.cloud/v1';
const MODEL = process.env.REVIEW_LLM || 'google/gemini-3.5-flash';
const TIMEOUT_MS = 50_000;

/** The model didn't take the question, so it cost nothing. */
export class NotAsked extends Error {}

/**
 * Asks a model for an answer in a fixed JSON format, through LiveKit Inference: the same
 * keys and the same bill as the calls. Throws if there is no usable answer.
 */
export async function askForJson(
  instructions: string,
  input: string,
  schema: object
): Promise<unknown> {
  const token = new AccessToken(process.env.LIVEKIT_API_KEY, process.env.LIVEKIT_API_SECRET, {
    identity: 'web',
    ttl: '2m',
  });
  token.addInferenceGrant({ perform: true });

  const response = await fetch(`${GATEWAY}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${await token.toJwt()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: 'system', content: instructions },
        { role: 'user', content: input },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: { name: 'result', strict: true, schema },
      },
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  // The body of an error may repeat the input, so only the status is passed on.
  if (!response.ok) throw new NotAsked(`The model answered with HTTP ${response.status}`);
  const answer = await response.json();
  try {
    return JSON.parse(answer.choices[0].message.content);
  } catch {
    // JSON.parse puts a piece of the text into its own message. This one doesn't.
    throw new Error('The model’s answer was not JSON');
  }
}

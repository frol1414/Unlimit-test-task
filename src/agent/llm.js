import OpenAI from 'openai';
import { ZodError } from 'zod';

let client = null;

function getClient() {
  if (!client) {
    client = new OpenAI({
      apiKey: process.env.GROQ_API_KEY,
      baseURL: 'https://api.groq.com/openai/v1',
    });
  }
  return client;
}

/**
 * Calls the LLM with retry logic and Zod schema validation.
 *
 * @param {(errorContext: string | null) => object[]} buildMessages
 *   Factory that returns the messages array for a given attempt.
 *   Receives the previous error description on retries, or null on the first attempt.
 * @param {import('zod').ZodTypeAny} zodSchema - Schema to validate the parsed JSON against.
 * @param {number} maxRetries - Maximum number of attempts (default 3).
 * @returns {Promise<object>} Validated, parsed response object.
 */
export async function callLLMWithRetry(buildMessages, zodSchema, maxRetries = 3) {
  let lastError = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const errorContext = lastError ? formatError(lastError) : null;
    const messages = buildMessages(errorContext);

    try {
      const response = await getClient().chat.completions.create({
        model: 'llama-3.1-8b-instant',
        messages,
        temperature: 0.2,
        response_format: { type: 'json_object' },
      });

      const raw = response.choices[0].message.content;
      const parsed = JSON.parse(raw);
      return zodSchema.parse(parsed);
    } catch (err) {
      lastError = err;
      console.warn(`[LLM] Attempt ${attempt}/${maxRetries} failed: ${formatError(err)}`);
      if (attempt === maxRetries) break;
    }
  }

  throw new Error(`LLM call failed after ${maxRetries} attempts. Last error: ${formatError(lastError)}`);
}


function formatError(err) {
  if (err instanceof ZodError) {
    const details = err.errors.map((e) => `'${e.path.join('.')}': ${e.message}`).join('; ');
    return `Schema validation error — ${details}`;
  }
  if (err instanceof SyntaxError) {
    return `JSON parse error — ${err.message}`;
  }
  return err.message ?? String(err);
}

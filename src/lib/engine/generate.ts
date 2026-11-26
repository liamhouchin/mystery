import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { GenerationInputSchema, type GenerationInput } from "./input";
import { buildCorrectionPrompt, buildUserPrompt, SYSTEM_PROMPT } from "./prompt";
import { MysterySchema, type Mystery } from "./schema";
import { validateMystery } from "./validate";

export const DEFAULT_MODEL = "claude-sonnet-5-5";
export const MAX_ATTEMPTS = 3;
const MAX_TOKENS = 20000; // the largest a non-streaming request may ask for

export type Usage = {
  inputTokens: number;
  outputTokens: number;
  cacheWriteTokens: number;
  cacheReadTokens: number;
};

export type Attempt = { failures: string[]; usage: Usage; ms: number; stopReason: string | null };

export type GenerationResult =
  | { ok: true; mystery: Mystery; model: string; attempts: Attempt[]; usage: Usage }
  | { ok: false; model: string; attempts: Attempt[]; usage: Usage };

/** What a guest's screen may say when generation fails. Never names or story text. */
export const PUBLIC_FAILURE = "The story would not come together. Try again.";

const zero = (): Usage => ({ inputTokens: 0, outputTokens: 0, cacheWriteTokens: 0, cacheReadTokens: 0 });

const add = (a: Usage, b: Usage): Usage => ({
  inputTokens: a.inputTokens + b.inputTokens,
  outputTokens: a.outputTokens + b.outputTokens,
  cacheWriteTokens: a.cacheWriteTokens + b.cacheWriteTokens,
  cacheReadTokens: a.cacheReadTokens + b.cacheReadTokens,
});

export function modelName(): string {
  return process.env.MYSTERY_MODEL?.trim() || DEFAULT_MODEL;
}

/**
 * Writes and checks a mystery. One call, then up to two corrections: each
 * correction sends the model its previous mystery and the list of failed
 * checks, instead of asking again from scratch.
 *
 * The result's failures name guests and quote the story. Log them on the
 * server; show guests PUBLIC_FAILURE.
 */
export async function generateMystery(
  rawInput: GenerationInput,
  opts: { client?: Anthropic; model?: string; maxAttempts?: number } = {},
): Promise<GenerationResult> {
  const input = GenerationInputSchema.parse(rawInput);
  const client = opts.client ?? new Anthropic({ maxRetries: 4 });
  const model = opts.model ?? modelName();
  const maxAttempts = opts.maxAttempts ?? MAX_ATTEMPTS;

  const messages: Anthropic.MessageParam[] = [{ role: "user", content: buildUserPrompt(input) }];
  const attempts: Attempt[] = [];
  let usage = zero();

  for (let n = 1; n <= maxAttempts; n++) {
    const started = Date.now();
    const res = await client.messages.create({
      model,
      max_tokens: MAX_TOKENS,
      system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
      output_config: { format: zodOutputFormat(MysterySchema) },
      messages,
    });

    const u: Usage = {
      inputTokens: res.usage.input_tokens,
      outputTokens: res.usage.output_tokens,
      cacheWriteTokens: res.usage.cache_creation_input_tokens ?? 0,
      cacheReadTokens: res.usage.cache_read_input_tokens ?? 0,
    };
    usage = add(usage, u);

    const text = res.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("");

    let failures: string[];
    let mystery: Mystery | null = null;

    if (res.stop_reason === "max_tokens") {
      failures = ["The mystery was cut off before it finished. Write it more tightly: shorter timeline events and clues."];
    } else {
      const parsed = safeJson(text);
      const checked = parsed === undefined ? null : MysterySchema.safeParse(parsed);
      if (!checked?.success) {
        failures = ["The output did not match the required JSON shape."];
      } else {
        mystery = checked.data;
        failures = validateMystery(mystery, input);
      }
    }

    attempts.push({ failures, usage: u, ms: Date.now() - started, stopReason: res.stop_reason });
    if (mystery && failures.length === 0) return { ok: true, mystery, model, attempts, usage };

    // Correct from the previous mystery when there is one; otherwise start over.
    if (mystery) {
      messages.splice(1);
      messages.push({ role: "assistant", content: text }, { role: "user", content: buildCorrectionPrompt(failures) });
    } else {
      messages.splice(1);
    }
  }

  return { ok: false, model, attempts, usage };
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

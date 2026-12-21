import { z } from "zod";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { GenerationInputSchema, type GenerationInput } from "./input";
import { buildCorrectionPrompt, buildUserPrompt, SYSTEM_PROMPT } from "./prompt";
import { MysterySchema, type Mystery } from "./schema";
import { repairMystery } from "./repair";
import { validateMystery } from "./validate";

export const DEFAULT_MODEL = "claude-sonnet-5-5";
export const MAX_ATTEMPTS = 3;
/** Streaming lets a call run long, so thinking can never crowd out the mystery itself. */
const MAX_TOKENS = 32000;

export type Effort = "off" | "low" | "medium" | "high";
/**
 * How hard the model thinks before writing. In testing on Sonnet 5.5:
 * - its own default thought past 20,000 tokens and never wrote the mystery;
 * - "low" passed at 4 and 6 guests but ran out of room at 8 and took up to 12 minutes;
 * - "off" passed 4 of 4, usually after one correction, in under a minute per
 *   attempt, at 15 to 33 cents a mystery. One attempt fits in one request.
 */
export const DEFAULT_EFFORT: Effort = "off";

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

// A nested array of citation objects exceeds the provider's grammar limit.
// Only the wire format is flat. Save and validate structured sources as before.
const WireMystery = MysterySchema.extend({
  solution: MysterySchema.shape.solution.extend({ howItFits: z.array(z.string()) }),
});
const JSON_SCHEMA = zodOutputFormat(WireMystery).schema;

function parseCitation(line: string): Mystery["solution"]["howItFits"][number] {
  const match = /^\[([a-z0-9-]+)\|(?:guest:(.+?)|exhibit:([1-9]\d*))\]\s*(.*)$/s.exec(line.trim());
  // Leave malformed references unresolved so the validator requests a correction.
  if (!match) return { roomId: "", guest: "", exhibit: 0, text: line };
  return { roomId: match[1]!, guest: match[2]?.trim() ?? "", exhibit: Number(match[3] ?? 0), text: match[4]!.trim() };
}

/** What a guest's screen may say when generation fails. Never names or story text. */
export const PUBLIC_FAILURE = "The story would not come together. Try again.";

export const zeroUsage = (): Usage => ({ inputTokens: 0, outputTokens: 0, cacheWriteTokens: 0, cacheReadTokens: 0 });

export const addUsage = (a: Usage, b: Usage): Usage => ({
  inputTokens: a.inputTokens + b.inputTokens,
  outputTokens: a.outputTokens + b.outputTokens,
  cacheWriteTokens: a.cacheWriteTokens + b.cacheWriteTokens,
  cacheReadTokens: a.cacheReadTokens + b.cacheReadTokens,
});

export function modelName(): string {
  return process.env.MYSTERY_MODEL?.trim() || DEFAULT_MODEL;
}

export function effortLevel(): Effort {
  const e = process.env.MYSTERY_EFFORT?.trim();
  return e === "off" || e === "low" || e === "medium" || e === "high" ? e : DEFAULT_EFFORT;
}

/**
 * Writes and checks a mystery. One call, then up to two corrections: each
 * correction sends the model its previous mystery and the list of failed
 * checks, instead of asking again from scratch.
 *
 * The result's failures name guests and quote the story. Log them on the
 * server; show guests PUBLIC_FAILURE.
 */
export type EngineOptions = { client?: Anthropic; model?: string; effort?: Effort };

/**
 * What a failed attempt leaves for the next one. Kept on the game row between
 * requests, because one attempt takes two to four minutes and a hosting
 * platform may stop a request after five.
 */
export type PreviousAttempt = { text: string; failures: string[] } | null;

export type AttemptResult = Attempt & {
  model: string;
  mystery: Mystery | null; // set only when every check passed
  /** What the next attempt should build on: a mystery to correct, or null to start over. */
  next: PreviousAttempt;
};

/**
 * One call to the model. With a previous attempt that produced a mystery, it
 * sends that mystery back with the list of failed checks to correct, instead
 * of asking again from scratch.
 */
export async function attemptMystery(
  rawInput: GenerationInput,
  previous: PreviousAttempt,
  opts: EngineOptions = {},
): Promise<AttemptResult> {
  const input = GenerationInputSchema.parse(rawInput);
  const client = opts.client ?? new Anthropic({ maxRetries: 4 });
  const model = opts.model ?? modelName();
  const effort = opts.effort ?? effortLevel();

  const messages: Anthropic.MessageParam[] = [{ role: "user", content: buildUserPrompt(input) }];
  if (previous) {
    messages.push(
      { role: "assistant", content: previous.text },
      { role: "user", content: buildCorrectionPrompt(previous.failures) },
    );
  }

  const started = Date.now();
  const res = await client.messages
    .stream({
      model,
      max_tokens: MAX_TOKENS,
      system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
      // Schema only, no SDK parser: with thinking, the JSON can arrive split
      // across several text blocks, and the SDK would parse each block alone.
      // The blocks are joined and parsed below.
      output_config: {
        format: { type: "json_schema", schema: JSON_SCHEMA },
        ...(effort === "off" ? {} : { effort }),
      },
      // "off": this model's name for no thinking before answering.
      ...(effort === "off" ? { thinking: { type: "between_tools" } as unknown as Anthropic.ThinkingConfigParam } : {}),
      messages,
    })
    .finalMessage();

  const usage: Usage = {
    inputTokens: res.usage.input_tokens,
    outputTokens: res.usage.output_tokens,
    cacheWriteTokens: res.usage.cache_creation_input_tokens ?? 0,
    cacheReadTokens: res.usage.cache_read_input_tokens ?? 0,
  };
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
    const checked = parsed === undefined ? null : WireMystery.safeParse(parsed);
    if (!checked?.success) {
      failures = ["The output did not match the required JSON shape."];
    } else {
      const { solution } = checked.data;
      mystery = repairMystery({
        ...checked.data,
        solution: { ...solution, howItFits: solution.howItFits.map(parseCitation) },
      }, input);
      failures = validateMystery(mystery, input);
    }
  }

  const base = { failures, usage, ms: Date.now() - started, stopReason: res.stop_reason, model };
  if (mystery && failures.length === 0) return { ...base, mystery, next: null };
  // Correct from this mystery if there is one; otherwise the next attempt starts over.
  return { ...base, mystery: null, next: mystery ? { text, failures } : null };
}

/** Writes and checks a mystery in one go, up to maxAttempts calls. Used by gen:sample. */
export async function generateMystery(
  rawInput: GenerationInput,
  opts: EngineOptions & { maxAttempts?: number } = {},
): Promise<GenerationResult> {
  const model = opts.model ?? modelName();
  const attempts: Attempt[] = [];
  let usage = zeroUsage();
  let previous: PreviousAttempt = null;

  for (let n = 1; n <= (opts.maxAttempts ?? MAX_ATTEMPTS); n++) {
    const a = await attemptMystery(rawInput, previous, { ...opts, model });
    attempts.push({ failures: a.failures, usage: a.usage, ms: a.ms, stopReason: a.stopReason });
    usage = addUsage(usage, a.usage);
    if (a.mystery) return { ok: true, mystery: a.mystery, model, attempts, usage };
    previous = a.next;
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

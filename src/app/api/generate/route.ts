import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import {
  anthropic,
  CLAUDE_MODEL,
  GENERATION_MAX_TOKENS,
} from "@/lib/anthropic";
import { MysterySchema } from "@/lib/schemas/mystery";
import { validateMystery } from "@/lib/validation/mystery-checks";
import {
  buildSystemPromptText,
  buildUserPrompt,
} from "@/lib/prompt/build-prompt";
import {
  SetupConfigSchema,
  type SetupConfig,
} from "@/lib/schemas/setup-form";

// Vercel Fluid Compute / serverless cap — see RESEARCH.md Pitfall 3.
// Railway runs persistent containers and ignores this, so it's harmless there.
export const maxDuration = 300;
export const runtime = "nodejs";

export async function POST(req: Request): Promise<Response> {
  let config: SetupConfig;
  try {
    const body = await req.json();
    config = SetupConfigSchema.parse(body);
  } catch (err) {
    return new Response(
      JSON.stringify({ error: `Invalid setup config: ${(err as Error).message}` }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const emit = (data: Record<string, unknown>): void => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };

      try {
        // D-12: emit all 4 labels up-front; the client cycles them on a timer.
        emit({ label: "Building the crime timeline..." });
        emit({ label: "Assigning secrets..." });
        emit({ label: "Writing character briefs..." });
        emit({ label: "Scheduling clue delivery..." });

        const MAX_ATTEMPTS = 3;
        const allFailures: string[] = [];

        for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
          // D-01: a single Anthropic API call returns the whole mystery JSON.
          const message = await anthropic.messages.parse({
            model: CLAUDE_MODEL,
            max_tokens: GENERATION_MAX_TOKENS,
            system: buildSystemPromptText(config),
            output_config: { format: zodOutputFormat(MysterySchema) },
            messages: [
              { role: "user", content: buildUserPrompt(config) },
            ],
          });

          const mystery = message.parsed_output;
          if (!mystery) {
            allFailures.push(`Attempt ${attempt}: SDK returned null parsed_output`);
            continue;
          }

          // D-03: all 6 checks must pass before any storage or SMS happens.
          const validation = validateMystery(mystery, config);
          if (validation.ok) {
            emit({ done: true, mystery });
            return;
          }

          allFailures.push(
            `Attempt ${attempt}: ${validation.failures.join("; ")}`,
          );
        }

        emit({
          error: `Mystery generation failed after ${MAX_ATTEMPTS} attempts. Please try again. Details: ${allFailures.join(" | ")}`,
        });
      } catch (err) {
        emit({ error: `Generation error: ${(err as Error).message}` });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "X-Content-Type-Options": "nosniff",
      Connection: "keep-alive",
    },
  });
}

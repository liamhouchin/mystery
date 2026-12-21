import { expect, it, vi } from "vitest";
import type Anthropic from "@anthropic-ai/sdk";
import { sampleInput, validMystery } from "./fixture";
import { attemptMystery } from "./generate";

const input = sampleInput(4, 3);
const first = input.rooms[0]!.id;
const lines = [
  `[${first}|guest:Laura] A clue.`,
  `[${first}|exhibit:1] The first exhibit.`,
  `[${input.rooms[1]!.id}|exhibit:2] The next exhibit.`,
];

function mockProvider(howItFits: string[]) {
  const story = validMystery(input);
  const text = JSON.stringify({ ...story, solution: { ...story.solution, howItFits } });
  const stream = vi.fn((_request: unknown) => ({
    finalMessage: async () => ({ stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 },
      content: [{ type: "text", text }] }),
  }));
  return { stream, client: { messages: { stream } } as unknown as Anthropic };
}

it("keeps the provider grammar flat and expands citations before validation", async () => {
  const { client, stream } = mockProvider(lines);
  const result = await attemptMystery(input, null, { client });
  expect(stream.mock.calls[0]![0]).toMatchObject({
    output_config: { format: { schema: { properties: { solution: { properties: {
      howItFits: { type: "array", items: { type: "string" } },
    } } } } } },
  });
  expect(result.failures).toEqual([]);
  expect(result.mystery?.solution.howItFits[0]).toEqual({ roomId: first, guest: "Laura", exhibit: 0, text: "A clue." });
  expect(result.mystery?.solution.howItFits[1]).toMatchObject({ guest: "", exhibit: 1 });
});

it.each(["Unsupported claim", `[${first}|exhibit:8] Missing source`])("rejects %s and keeps correction input flat", async bad => {
  const howItFits = [...lines, bad];
  const { client } = mockProvider(howItFits);
  const result = await attemptMystery(input, null, { client });
  expect(result.mystery).toBeNull();
  expect(result.failures.join()).toMatch(/howItFits/);
  expect(JSON.parse(result.next!.text).solution.howItFits).toEqual(howItFits);
});

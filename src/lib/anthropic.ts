import Anthropic from "@anthropic-ai/sdk";

export const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

// D-14: pinned alias for sonnet 4.6. Do not use dated snapshots — they retire.
export const CLAUDE_MODEL = "claude-sonnet-4-6" as const;

// Mystery JSON typically 4k-10k tokens; 16k is a safe ceiling.
export const GENERATION_MAX_TOKENS = 16000;

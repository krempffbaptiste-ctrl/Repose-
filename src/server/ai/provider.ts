import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { env, integrations } from "../env";
import { IntentSchema, localParse, type Intent } from "./intent";

export type ParseResult = { intent: Intent; provider: "local" | "anthropic"; note?: string };

const SYSTEM = `You extract a travel-hub visitor's needs for RIPOSE (rest cabins, showers, toilets, food, workspaces, wellness, sport, luggage lockers).
Return only the structured fields. durationMin is the requested duration of that need in minutes, or null if unspecified.
deadlineMin is how many minutes from now the person must leave, or null. place is a place name mentioned, or null.
Set medical=true if the message asks about symptoms, illness, medication or anything medical. Never give medical advice.`;

let client: Anthropic | null = null;

/**
 * Provider-agnostic intent extraction. The external model is used only when configured AND the user
 * consented ('ai_assistant'); it receives the message text only (no account data). Otherwise: local parser.
 */
export async function parseIntent(text: string, opts: { consented: boolean }): Promise<ParseResult> {
  const local = localParse(text);
  if (!integrations.ai || env.AI_PROVIDER !== "anthropic" || !opts.consented) return { intent: local, provider: "local" };
  try {
    client ??= new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, timeout: 20_000, maxRetries: 1 });
    // Server-side refusal fallback (beta): a declined request is re-run on a fallback model chosen by the API.
    const res = await client.beta.messages.parse({
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      model: env.ANTHROPIC_MODEL,
      max_tokens: 2000,
      output_config: { effort: "low", format: zodOutputFormat(IntentSchema) },
      system: SYSTEM,
      messages: [{ role: "user", content: text.slice(0, 1000) }],
    });
    if (res.stop_reason === "refusal" || !res.parsed_output) return { intent: local, provider: "local", note: "provider_declined" };
    return { intent: res.parsed_output, provider: "anthropic" };
  } catch (e) {
    if (e instanceof Anthropic.APIError) console.error("AI provider error", e.status);
    else console.error("AI provider error");
    return { intent: local, provider: "local", note: "provider_error" };
  }
}

// brainy-dictation 진입점 — 설명과 계약은 handler.ts 맨 위.
// 비밀값(Supabase → Edge Functions → Secrets): BRAINY_DICTATION_OPENAI_KEY · BRAINY_DICTATION_CLAUDE_KEY
import { createHandler } from "./handler.ts";

Deno.serve(createHandler({
  env: (name) => Deno.env.get(name),
  fetch: (input, init) => fetch(input, init),
  log: (line) => console.error(line),
}));

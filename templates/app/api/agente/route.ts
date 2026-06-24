/**
 * PIEZA 3 (endpoint) — Chat del agente con tool-calling.
 * El agente consulta, compra y responde; las tools hacen el trabajo real.
 * Requiere: npm i ai @ai-sdk/openai zod  (o el provider que uses).
 */
import { streamText } from "ai";
import { openai } from "@ai-sdk/openai";
import { crearHerramientas, SYSTEM_PROMPT, type Autorizacion } from "@/lib/agent-tools";

export async function POST(req: Request) {
  const { messages, token, auth } = (await req.json()) as {
    messages: { role: "user" | "assistant"; content: string }[];
    token: string;
    auth: Autorizacion;
  };

  const result = streamText({
    model: openai("gpt-4o-mini"), // cámbialo por tu modelo (OpenRouter, etc.)
    system: SYSTEM_PROMPT,
    messages,
    tools: crearHerramientas(token, auth),
    maxSteps: 5, // permite: ver catálogo → comprar → responder
  });

  return result.toDataStreamResponse();
}

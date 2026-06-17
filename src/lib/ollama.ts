import "server-only";
import type { OllamaModel, OllamaStatus } from "@/types";

const BASE_URL = process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434";
const DEFAULT_MODEL = process.env.OLLAMA_DEFAULT_MODEL || "llama3";

/** fetch with a hard timeout so offline detection never blocks the UI. */
async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 4000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal, cache: "no-store" });
  } finally {
    clearTimeout(timer);
  }
}

interface OllamaTagsResponse {
  models?: {
    name: string;
    size?: number;
    details?: { family?: string; parameter_size?: string };
    modified_at?: string;
  }[];
}

/** List models installed in the local Ollama instance. */
export async function listModels(): Promise<OllamaModel[]> {
  const res = await fetchWithTimeout(`${BASE_URL}/api/tags`, {}, 3000);
  if (!res.ok) throw new Error(`Ollama responded ${res.status}`);
  const data = (await res.json()) as OllamaTagsResponse;
  return (data.models ?? []).map((m) => ({
    name: m.name,
    size: m.size,
    family: m.details?.family,
    parameterSize: m.details?.parameter_size,
    modifiedAt: m.modified_at,
  }));
}

/** Full status incl. availability — never throws. */
export async function getOllamaStatus(): Promise<OllamaStatus> {
  try {
    const models = await listModels();
    return { available: true, baseUrl: BASE_URL, models };
  } catch (err) {
    return {
      available: false,
      baseUrl: BASE_URL,
      models: [],
      error: err instanceof Error ? err.message : "Ollama is not reachable",
    };
  }
}

export async function isOllamaAvailable(): Promise<boolean> {
  try {
    await fetchWithTimeout(`${BASE_URL}/api/tags`, {}, 2000);
    return true;
  } catch {
    return false;
  }
}

interface GenerateOptions {
  model?: string;
  system?: string;
  temperature?: number;
  /** Force JSON output mode. */
  json?: boolean;
  timeoutMs?: number;
}

/** Single-shot text generation against Ollama. Throws if unreachable. */
export async function generate(prompt: string, opts: GenerateOptions = {}): Promise<string> {
  const body = {
    model: opts.model || DEFAULT_MODEL,
    prompt,
    system: opts.system,
    stream: false,
    format: opts.json ? "json" : undefined,
    options: { temperature: opts.temperature ?? 0.7 },
  };
  const res = await fetchWithTimeout(
    `${BASE_URL}/api/generate`,
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) },
    opts.timeoutMs ?? 60_000,
  );
  if (!res.ok) throw new Error(`Ollama generate failed (${res.status})`);
  const data = (await res.json()) as { response?: string };
  return (data.response ?? "").trim();
}

/**
 * Generate and parse JSON. Returns the parsed value or `null` on any failure
 * (unreachable, invalid JSON, etc.) so callers can fall back to local logic.
 */
export async function generateJson<T>(prompt: string, opts: GenerateOptions = {}): Promise<T | null> {
  try {
    const raw = await generate(prompt, { ...opts, json: true });
    // Models sometimes wrap JSON in prose or code fences; extract the object.
    const match = raw.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
    const text = match ? match[0] : raw;
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export const ollamaConfig = { baseUrl: BASE_URL, defaultModel: DEFAULT_MODEL };

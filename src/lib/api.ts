import "server-only";
import { NextResponse } from "next/server";
import { ZodError, type ZodTypeAny, type z } from "zod";

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

export function bad(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

export function unauthorized(message = "Not authenticated") {
  return NextResponse.json({ error: message }, { status: 401 });
}

export function forbidden(message = "Not authorized") {
  return NextResponse.json({ error: message }, { status: 403 });
}

export function serverError(message = "Something went wrong") {
  return NextResponse.json({ error: message }, { status: 500 });
}

/** Parse + validate a request body against a Zod schema (returns the parsed OUTPUT type). */
export async function parseBody<S extends ZodTypeAny>(
  req: Request,
  schema: S,
): Promise<{ data: z.infer<S> } | { error: NextResponse }> {
  try {
    const json = await req.json();
    const data = schema.parse(json) as z.infer<S>;
    return { data };
  } catch (err) {
    if (err instanceof ZodError) {
      const first = err.errors[0];
      return { error: bad(first ? `${first.path.join(".")}: ${first.message}` : "Invalid request", 422, { issues: err.errors }) };
    }
    return { error: bad("Invalid JSON body") };
  }
}

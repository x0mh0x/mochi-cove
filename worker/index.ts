const MAX_GEMINI_BODY_BYTES = 6 * 1024 * 1024;
const MODEL_NAME_RE = /^[a-zA-Z0-9._-]{3,64}$/;
const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function createByteLimitStream(maxBytes: number): TransformStream<Uint8Array, Uint8Array> {
  let received = 0;
  return new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      received += chunk.byteLength;
      if (received > maxBytes) {
        controller.error(new Error("PAYLOAD_TOO_LARGE"));
        return;
      }
      controller.enqueue(chunk);
    },
  });
}

async function handleGeminiProxy(request: Request): Promise<Response> {
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const apiKey = request.headers.get("X-Gemini-Api-Key")?.trim();
  if (!apiKey) {
    return jsonResponse({ error: "Missing X-Gemini-Api-Key header" }, 401);
  }

  const rawModel = request.headers.get("X-Gemini-Model")?.trim() || "gemini-3.8-flash";
  if (!MODEL_NAME_RE.test(rawModel)) {
    return jsonResponse({ error: "Invalid Gemini model identifier" }, 400);
  }

  const contentLengthHeader = request.headers.get("Content-Length");
  if (contentLengthHeader !== null) {
    const parsedLength = Number(contentLengthHeader);
    if (!Number.isFinite(parsedLength) || parsedLength < 0 || parsedLength > MAX_GEMINI_BODY_BYTES) {
      return jsonResponse({ error: "Request body exceeds 6 MB limit" }, 413);
    }
  }

  if (!request.body) {
    return jsonResponse({ error: "Missing JSON request body" }, 400);
  }

  console.log(
    JSON.stringify({
      message: "gemini_proxy_request",
      model: rawModel,
      hasContentLength: contentLengthHeader !== null,
    }),
  );

  try {
    const boundedStream = request.body.pipeThrough(createByteLimitStream(MAX_GEMINI_BODY_BYTES));
    const upstreamUrl = `${GEMINI_API_BASE}/models/${encodeURIComponent(rawModel)}:generateContent`;

    const upstream = await fetch(upstreamUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: boundedStream,
    });

    console.log(
      JSON.stringify({
        message: "gemini_proxy_response",
        model: rawModel,
        status: upstream.status,
      }),
    );

    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("Content-Type") ?? "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    if (errMsg.includes("PAYLOAD_TOO_LARGE")) {
      return jsonResponse({ error: "Request body exceeds 6 MB limit" }, 413);
    }
    console.error(
      JSON.stringify({
        message: "gemini_proxy_error",
        model: rawModel,
        error: errMsg,
      }),
    );
    return jsonResponse({ error: "Failed to reach Gemini API" }, 502);
  }
}

interface GeminiModelsListPayload {
  models?: Array<{
    name?: string;
    displayName?: string;
    supportedGenerationMethods?: string[];
  }>;
  error?: {
    message?: string;
  };
}

async function handleGeminiVerify(request: Request): Promise<Response> {
  if (request.method !== "GET") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const apiKey = request.headers.get("X-Gemini-Api-Key")?.trim();
  if (!apiKey) {
    return jsonResponse({ ok: false, error: "Missing X-Gemini-Api-Key header" }, 401);
  }

  console.log(JSON.stringify({ message: "gemini_verify_request" }));

  try {
    const upstream = await fetch(`${GEMINI_API_BASE}/models?pageSize=50`, {
      method: "GET",
      headers: {
        "x-goog-api-key": apiKey,
      },
    });

    const data = (await upstream.json()) as GeminiModelsListPayload;
    if (!upstream.ok) {
      const safeError = data?.error?.message || `Gemini API returned status ${upstream.status}`;
      console.error(
        JSON.stringify({
          message: "gemini_verify_failed",
          status: upstream.status,
        }),
      );
      return jsonResponse({ ok: false, error: safeError }, upstream.status);
    }

    const models = (data.models ?? [])
      .map((m) => (m.name ?? "").replace(/^models\//, ""))
      .filter((name) => name.startsWith("gemini-"));

    console.log(
      JSON.stringify({
        message: "gemini_verify_success",
        modelCount: models.length,
      }),
    );

    return jsonResponse({ ok: true, models });
  } catch (err) {
    console.error(
      JSON.stringify({
        message: "gemini_verify_error",
        error: err instanceof Error ? err.message : String(err),
      }),
    );
    return jsonResponse({ ok: false, error: "Network error verifying Gemini API key" }, 502);
  }
}

export default {
  async fetch(request: Request, _env: Env, _ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/health" && request.method === "GET") {
      return jsonResponse({
        ok: true,
        service: "mochi-cove",
        version: "1.0.0",
      });
    }

    if (url.pathname === "/api/gemini") {
      return handleGeminiProxy(request);
    }

    if (url.pathname === "/api/gemini/verify") {
      return handleGeminiVerify(request);
    }

    if (url.pathname.startsWith("/api/")) {
      return jsonResponse({ error: "API route not found" }, 404);
    }

    return jsonResponse({ error: "Not found" }, 404);
  },
} satisfies ExportedHandler<Env>;

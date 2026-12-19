const MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3-flash-preview",
  "gemini-2.5-flash"
];

const RETRYABLE_STATUS = new Set([408, 429, 500, 502, 503, 504]);
const FALLBACK_ON_STATUS = new Set([400, 404, 408, 429, 500, 502, 503, 504]);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function callGeminiModel(model, payload, apiKey, timeoutMs = 25000) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    const isTimeout = err?.name === "AbortError";
    return {
      ok: false,
      status: isTimeout ? 504 : 500,
      data: { error: { message: isTimeout ? "Gemini request timeout" : (err?.message || "Network error") } }
    };
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY belum diatur di Vercel Environment Variables." });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const { imageBase64, mimeType = "image/jpeg", prompt } = body;

    if (!imageBase64 || !prompt) {
      return res.status(400).json({ error: "Payload tidak lengkap: imageBase64 dan prompt wajib ada." });
    }

    const safeMime = /^image\/(jpeg|jpg|png|webp)$/i.test(mimeType) ? mimeType : "image/jpeg";
    const payload = {
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: safeMime,
                data: imageBase64
              }
            }
          ]
        }
      ],
      generationConfig: {
        responseMimeType: "application/json"
      }
    };

    let lastStatus = 503;
    let lastMessage = "Gemini API sedang sibuk (503).";

    for (const model of MODELS) {
      for (let attempt = 0; attempt < 3; attempt++) {
        const result = await callGeminiModel(model, payload, apiKey);
        if (result.ok) {
          return res.status(200).json({
            ...result.data,
            _meta: { model, attempts: attempt + 1 }
          });
        }

        lastStatus = result.status;
        lastMessage = result.data?.error?.message || `Gemini API error (${result.status})`;

        if (result.status === 401 || result.status === 403) {
          return res.status(result.status).json({ error: lastMessage, model });
        }

        if (!RETRYABLE_STATUS.has(result.status)) {
          break;
        }

        if (attempt < 2) {
          const jitter = Math.floor(Math.random() * 250);
          await sleep(600 * (attempt + 1) + jitter);
        }
      }

      if (!FALLBACK_ON_STATUS.has(lastStatus)) {
        break;
      }
    }

    return res.status(lastStatus).json({
      error: `${lastMessage} (sudah mencoba retry & fallback model)`,
      modelsTried: MODELS
    });
  } catch (err) {
    return res.status(500).json({ error: err?.message || "Internal server error" });
  }
}

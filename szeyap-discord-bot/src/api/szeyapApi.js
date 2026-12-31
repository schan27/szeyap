const DEFAULT_BASE_URL = "http://localhost:8000";
const TIMEOUT_MS = 8000;

// `message` is safe to show to Discord users. `kind` is "unavailable" when the API could not be
// reached and "rejected" when it answered but could not process the input.
class ApiError extends Error {
  constructor(kind, message, cause) {
    super(message, { cause });
    this.name = "ApiError";
    this.kind = kind;
  }
}

const unavailable = (cause) =>
  new ApiError(
    "unavailable",
    "Sorry, I can't reach the dictionary right now. Please try again in a bit!",
    cause
  );

async function get(path, params) {
  const base = (process.env.SZEYAP_API_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");
  let response;
  let body;
  try {
    response = await fetch(`${base}/api/${path}?${new URLSearchParams(params)}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.ok) body = await response.json();
  } catch (err) {
    throw unavailable(err);
  }
  // The API answers 500 for input it can't parse, so only gateway errors count as an outage.
  if ([502, 503, 504].includes(response.status)) {
    throw unavailable(new Error(`HTTP ${response.status}`));
  }
  if (!response.ok) {
    throw new ApiError(
      "rejected",
      "Sorry, the dictionary couldn't understand that. Try wording it differently!",
      new Error(`HTTP ${response.status}`)
    );
  }
  return body;
}

// dictionary: "SL_DICT" or "GC_DICT"
async function translate({ phrase, dictionary, language = "unk", penyim = false, limit }) {
  const { translations } = await get("translation", {
    phrase,
    dictionary,
    language,
    penyim,
    limit,
  });
  return translations;
}

// Resolves to { HSR, SL, GC, DJ, JW }
function romanize(phrase) {
  return get("romanizations", { phrase });
}

module.exports = { ApiError, translate, romanize };

type MyMemoryResponse = {
  responseData?: { translatedText?: string };
};

const BASE_URL = process.env.MYMEMORY_API_BASE_URL ?? "https://api.mymemory.translated.net";
const TIMEOUT_MS = 5000;

export async function translateToJapanese(text: string): Promise<string> {
  if (!text) {
    return "";
  }

  const params = new URLSearchParams({ q: text, langpair: "en|ja" });
  if (process.env.MYMEMORY_EMAIL) {
    params.set("de", process.env.MYMEMORY_EMAIL);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${BASE_URL}/get?${params.toString()}`, { signal: controller.signal });
    if (!response.ok) {
      return text;
    }
    const data = (await response.json()) as MyMemoryResponse;
    return data.responseData?.translatedText || text;
  } catch {
    return text;
  } finally {
    clearTimeout(timeout);
  }
}

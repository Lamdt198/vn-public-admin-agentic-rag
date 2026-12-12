import type {
  ChatRequest,
  ChatResponse,
  HealthResponse,
  RagConfigId,
  ThuTucDto,
} from "@/types/rag";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

export async function fetchHealth(
  signal?: AbortSignal
): Promise<HealthResponse> {
  const response = await fetch(`${API_BASE_URL}/api/health`, {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal,
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  return (await response.json()) as HealthResponse;
}

export async function fetchThuTucList(
  linhVuc = "ho-tich",
  signal?: AbortSignal
): Promise<ThuTucDto[]> {
  const response = await fetch(
    `${API_BASE_URL}/api/thu-tuc?linh_vuc=${encodeURIComponent(linhVuc)}`,
    {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal,
    }
  );

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const data = await response.json();
  return Array.isArray(data) ? (data as ThuTucDto[]) : [];
}

export async function sendChatQuestion(
  question: string,
  config: RagConfigId,
  signal?: AbortSignal
): Promise<ChatResponse> {
  const payload: ChatRequest = { question, config };

  const response = await fetch(`${API_BASE_URL}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) {
    let detail = `Máy chủ trả về mã lỗi ${response.status}`;
    try {
      const errBody = await response.json();
      if (errBody && typeof errBody === "object") {
        const msg =
          (errBody as Record<string, unknown>).detail ||
          (errBody as Record<string, unknown>).message ||
          (errBody as Record<string, unknown>).title;
        if (typeof msg === "string" && msg.trim()) {
          detail = msg;
        }
      }
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(detail);
  }

  const data = (await response.json()) as Partial<ChatResponse>;

  return {
    answer: data.answer ?? "",
    refused: Boolean(data.refused),
    confidence: typeof data.confidence === "number" ? data.confidence : 0,
    citations: Array.isArray(data.citations) ? data.citations : [],
    steps: Array.isArray(data.steps) ? data.steps : [],
    totalDurationMs:
      typeof data.totalDurationMs === "number" ? data.totalDurationMs : 0,
    totalTokens: typeof data.totalTokens === "number" ? data.totalTokens : 0,
  };
}

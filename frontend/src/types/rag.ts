export type RagConfigId =
  | "agentic-gemini"
  | "baseline-rag"
  | "agentic-no-rewrite"
  | "agentic-no-verify";

export type AppView = "home" | "procedures" | "detail" | "chat" | "status";

export interface RagConfigOption {
  id: RagConfigId;
  label: string;
  shortLabel: string;
  tag: string;
  description: string;
}

export const RAG_CONFIGS: RagConfigOption[] = [
  {
    id: "agentic-gemini",
    label: "Agentic Gemini (Đầy đủ)",
    shortLabel: "Agentic Gemini",
    tag: "Đề xuất",
    description:
      "Định tuyến ý định + 3 vòng truy xuất Hybrid/SQL + kiểm chứng trích dẫn",
  },
  {
    id: "baseline-rag",
    label: "RAG thường (Baseline)",
    shortLabel: "Baseline RAG",
    tag: "Đối chứng",
    description:
      "Truy xuất 1 vòng cơ bản, không viết lại truy vấn, không kiểm chứng",
  },
  {
    id: "agentic-no-rewrite",
    label: "Ablation: Không viết lại",
    shortLabel: "Không viết lại",
    tag: "Ablation B1",
    description: "Tắt bước viết lại truy vấn (Vòng 2) để đánh giá mức đóng góp",
  },
  {
    id: "agentic-no-verify",
    label: "Ablation: Không kiểm chứng",
    shortLabel: "Không kiểm chứng",
    tag: "Ablation B2",
    description:
      "Tắt bước kiểm chứng trích dẫn (Claim Verifier) để đánh giá ảo giác",
  },
];

export interface CitationDto {
  sourceFile: string;
  section: string;
  snippet: string;
  score: number;
}

export interface AgentStepDto {
  step: string;
  detail: string;
  durationMs: number;
}

export interface ChatRequest {
  question: string;
  config: RagConfigId;
}

export interface ChatResponse {
  answer: string;
  refused: boolean;
  confidence: number;
  citations: CitationDto[];
  steps: AgentStepDto[];
  totalDurationMs: number;
  totalTokens: number;
}

export interface HealthResponse {
  status: string;
  database?: string;
  mode?: string;
}

export interface ThuTucDto {
  maThuTuc: string;
  ten: string;
  linhVuc: string;
  coQuan: string;
  phiVnd: number;
  thoiHanNgay: number;
  vanBanCanCu?: string | null;
  urlGoc?: string | null;
}

export interface ConversationMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: Date;
  config?: RagConfigId;
  response?: ChatResponse;
  error?: string;
}

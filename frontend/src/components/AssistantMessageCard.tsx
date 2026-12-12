"use client";

import { useState, type ReactNode } from "react";
import { MessagePrimitive, useAuiState } from "@assistant-ui/react";
import { AlertTriangle, FileText } from "lucide-react";
import { REFUSAL_SUGGESTIONS } from "@/lib/procedures";
import {
  RAG_CONFIGS,
  type ChatResponse,
  type RagConfigId,
} from "@/types/rag";

interface AssistantMessageMetadata {
  response?: ChatResponse;
  config?: RagConfigId;
  error?: string;
}

interface AssistantMessageCardProps {
  onSelectSuggestion: (question: string) => void;
  onInspectResponse?: (response: ChatResponse, config?: RagConfigId) => void;
}

function formatTime(date?: Date): string {
  if (!date) return "";
  try {
    return date.toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function renderInlineEmphasis(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong
          key={idx}
          className="font-semibold text-[var(--color-text-primary)]"
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function formatScore(score: number): string {
  if (!Number.isFinite(score)) return "—";
  if (score <= 1) return `${Math.round(score * 100)}%`;
  return score.toFixed(2);
}

/**
 * Renders structured Vietnamese legal/procedure answers following Figma FIX 2 & FIX 5:
 * - Fee ("Phí:") and Processing Time ("Thời hạn:" / "Thời gian:") lines are grouped
 *   into a high-contrast #ECFDF5 / #065F46 bold box.
 * - DVCQG code lines are highlighted in #EAF2FC / #0B4F9C.
 */
function FormattedAnswer({ text }: { text: string }) {
  const rawLines = text.split(/\r?\n/);

  const feeTimeLines: string[] = [];
  const codeLines: string[] = [];
  const bodyLines: string[] = [];

  for (const raw of rawLines) {
    const trimmed = raw.trim();
    if (!trimmed) {
      bodyLines.push("");
      continue;
    }

    const plain = trimmed.replace(/\*\*/g, "").replace(/^[-*•]\s+/, "");

    if (/^(lệ\s*phí|phí|thời\s*hạn|thời\s*gian)\s*:/i.test(plain)) {
      feeTimeLines.push(plain);
    } else if (/^(mã\s*thủ\s*tục|tra\s*cứu\s*theo\s*mã)/i.test(plain)) {
      codeLines.push(plain);
    } else {
      bodyLines.push(trimmed);
    }
  }

  return (
    <div className="space-y-3">
      {/* Optional DVCQG code box (Figma FIX 2) */}
      {codeLines.length > 0 && (
        <div className="rounded-[12px] bg-[var(--color-primary-soft)] px-4 py-3 text-[12px] text-[var(--color-primary)]">
          <div className="font-bold">Tra cứu theo mã:</div>
          {codeLines.map((line, i) => (
            <p key={i} className="mt-0.5 font-medium">
              {line}
            </p>
          ))}
        </div>
      )}

      {/* Main structured body */}
      <div className="space-y-1.5 text-[14px] leading-relaxed text-[var(--color-text-primary)]">
        {bodyLines.map((line, index) => {
          if (!line) return <div key={index} className="h-1" />;

          const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
          if (bulletMatch) {
            return (
              <div key={index} className="flex items-start gap-2 pl-1">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-primary)]" />
                <p className="flex-1 text-[var(--color-text-secondary)]">
                  {renderInlineEmphasis(bulletMatch[1])}
                </p>
              </div>
            );
          }

          const numberedMatch = line.match(/^(\d+[.)])\s+(.*)$/);
          if (numberedMatch) {
            return (
              <div key={index} className="flex items-start gap-2 pl-1">
                <span className="min-w-[1.4rem] font-semibold text-[var(--color-text-primary)]">
                  {numberedMatch[1]}
                </span>
                <p className="flex-1 text-[var(--color-text-secondary)]">
                  {renderInlineEmphasis(numberedMatch[2])}
                </p>
              </div>
            );
          }

          if (line.startsWith("### ") || line.startsWith("## ")) {
            return (
              <h4
                key={index}
                className="pt-1 text-[14px] font-bold text-[var(--color-text-primary)]"
              >
                {renderInlineEmphasis(line.replace(/^#{2,3}\s+/, ""))}
              </h4>
            );
          }

          return (
            <p key={index} className="text-[var(--color-text-secondary)]">
              {renderInlineEmphasis(line)}
            </p>
          );
        })}
      </div>

      {/* Fee & Processing Time highlight box (Figma FIX 2 & FIX 5: 14px bold #065F46 on #ECFDF5) */}
      {feeTimeLines.length > 0 && (
        <div className="space-y-1 rounded-[12px] bg-[var(--color-success-bg)] px-4 py-3 text-[14px] font-bold text-[var(--color-success-text)]">
          {feeTimeLines.map((line, idx) => (
            <p key={idx} className="leading-snug">
              {line}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Matches Figma WEB 02 (Mo rong), FIX 2, and WEB 05 (Khong tim thay).
 */
export function AssistantMessageCard({
  onSelectSuggestion,
  onInspectResponse,
}: AssistantMessageCardProps) {
  const [expanded, setExpanded] = useState(false);

  const createdAt = useAuiState((s) => s.message.createdAt);
  const customMeta = useAuiState(
    (s) => s.message.metadata?.custom as AssistantMessageMetadata | undefined
  );

  const response = customMeta?.response;
  const configId = customMeta?.config;
  const error = customMeta?.error;
  const configMeta = RAG_CONFIGS.find((c) => c.id === configId);
  const timeText = formatTime(createdAt);

  const handleSelectForPanel = () => {
    if (response && onInspectResponse) {
      onInspectResponse(response, configId);
    }
  };

  return (
    <MessagePrimitive.Root
      onClick={handleSelectForPanel}
      className="flex w-full flex-col items-start"
    >
      {/* Assistant identity header (matches 02 - Chat hoi dap) */}
      <div className="mb-1.5 flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-primary)] text-[11px] font-bold text-white">
          ◆
        </div>
        <span className="text-[13px] font-bold text-[var(--color-text-primary)]">
          Trợ lý
        </span>
        {timeText && (
          <span className="text-[11px] text-[var(--color-text-muted)]">
            {timeText}
          </span>
        )}
        {configMeta && (
          <span className="rounded-md bg-[var(--color-primary-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-primary)]">
            {configMeta.shortLabel}
          </span>
        )}
      </div>

      {/* Error State */}
      {error && (
        <div className="w-full max-w-[700px] rounded-[12px] border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] p-4 text-[13px] text-[var(--color-danger-text)]">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-bold">
                Không thể nhận phản hồi từ máy chủ API
              </p>
              <p className="mt-1 leading-relaxed">
                Chi tiết: {error}. Kiểm tra lại Docker backend tại{" "}
                <code className="rounded bg-red-100 px-1 py-0.5 font-mono text-[12px]">
                  /api/health
                </code>{" "}
                rồi thử lại.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Refusal State — exact Figma WEB 05 - Khong tim thay */}
      {!error && response?.refused && (
        <div className="w-full max-w-[700px] space-y-4">
          <div
            role="status"
            className="rounded-[12px] bg-[var(--color-warning-bg)] p-5"
          >
            <h4 className="text-[15px] font-bold text-[var(--color-warning-text)]">
              Không tìm thấy thông tin trong tài liệu hiện có
            </h4>
            <p className="mt-2 text-[13px] leading-relaxed text-[var(--color-text-secondary)]">
              Mình chỉ trả lời từ 50 thủ tục hộ tịch và văn bản quy phạm pháp
              luật đã có. Không tìm thấy trong tài liệu — mình không đoán, bạn
              thử hỏi cách khác nhé.
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-[14px] font-bold text-[var(--color-text-primary)]">
              Gợi ý hỏi lại:
            </p>
            {REFUSAL_SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectSuggestion(suggestion);
                }}
                className="block w-full rounded-[12px] border border-[var(--color-border)] bg-white px-4 py-3 text-left text-[13px] font-medium text-[var(--color-primary)] transition-colors hover:border-[var(--color-primary-border)] hover:bg-[var(--color-primary-soft)]/50"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Answered State — Figma WEB 02 (Mo rong) & FIX 2 */}
      {!error && (!response || !response.refused) && (
        <div className="w-full max-w-[700px] rounded-[12px] bg-[var(--color-surface-bubble)] p-4 sm:p-5">
          {response?.answer ? (
            <FormattedAnswer text={response.answer} />
          ) : (
            <div className="text-[14px] leading-relaxed text-[var(--color-text-secondary)]">
              <MessagePrimitive.Parts />
            </div>
          )}

          {/* Grounded source footer line (#065F46 per Figma WEB 02 & FIX 5) */}
          {response && (
            <div className="mt-3.5 border-t border-slate-200/80 pt-3">
              <p className="text-[12px] font-medium text-[var(--color-success-text)]">
                {response.citations.length > 0
                  ? `Nguồn: dichvucong.gov.vn • Đã kiểm tra ${response.citations.length} nguồn (${response.citations
                      .map((c) => c.sourceFile)
                      .slice(0, 2)
                      .join(", ")})`
                  : "Nguồn: dichvucong.gov.vn • Tài liệu hành chính hộ tịch"}
              </p>

              {/* Expandable citations toggle (Figma FIX 6: Xem thêm ▾ / Thu gọn ▴) */}
              {response.citations.length > 0 && (
                <div className="mt-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setExpanded((prev) => !prev);
                    }}
                    className="text-[13px] font-medium text-[var(--color-primary)] hover:underline"
                  >
                    {expanded ? "Thu gọn ▴" : "Xem thêm ▾"}
                  </button>

                  {expanded && (
                    <div className="mt-2.5 space-y-2">
                      {response.citations.map((citation, idx) => (
                        <div
                          key={`${citation.sourceFile}-${citation.section}-${idx}`}
                          className="rounded-[10px] border border-[var(--color-border)] bg-white p-3 text-[12px]"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-text-primary)]">
                              <FileText className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                              {citation.sourceFile}
                              {citation.section ? ` — ${citation.section}` : ""}
                            </span>
                            <span className="rounded bg-[var(--color-primary-soft)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--color-primary)]">
                              {formatScore(citation.score)}
                            </span>
                          </div>
                          {citation.snippet && (
                            <p className="mt-1.5 border-l-2 border-[var(--color-primary)] pl-2.5 leading-relaxed text-[var(--color-text-secondary)]">
                              “{citation.snippet}”
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </MessagePrimitive.Root>
  );
}

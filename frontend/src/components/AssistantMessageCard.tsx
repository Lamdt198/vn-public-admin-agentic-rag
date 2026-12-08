"use client";

import { useState, type ReactNode } from "react";
import { MessagePrimitive, useAuiState } from "@assistant-ui/react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Cpu,
  FileText,
  HelpCircle,
  Landmark,
  Layers,
  ShieldAlert,
} from "lucide-react";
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
}

function renderInlineEmphasis(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[var(--color-text-primary)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function FormattedAnswer({ text }: { text: string }) {
  const lines = text.split(/\r?\n/);

  return (
    <div className="space-y-2 text-sm leading-relaxed text-[var(--color-text-secondary)] sm:text-[15px]">
      {lines.map((rawLine, index) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={index} className="h-1" />;
        }

        const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div key={index} className="flex items-start gap-2.5 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-primary)]" />
              <p className="flex-1">{renderInlineEmphasis(bulletMatch[1])}</p>
            </div>
          );
        }

        const numberedMatch = line.match(/^(\d+[.)])\s+(.*)$/);
        if (numberedMatch) {
          return (
            <div key={index} className="flex items-start gap-2 pl-1">
              <span className="min-w-[1.5rem] font-semibold text-[var(--color-primary)]">
                {numberedMatch[1]}
              </span>
              <p className="flex-1">{renderInlineEmphasis(numberedMatch[2])}</p>
            </div>
          );
        }

        if (line.startsWith("### ")) {
          return (
            <h4
              key={index}
              className="pt-1 text-sm font-bold text-[var(--color-text-primary)]"
            >
              {renderInlineEmphasis(line.slice(4))}
            </h4>
          );
        }

        if (line.startsWith("## ")) {
          return (
            <h3
              key={index}
              className="pt-1.5 text-base font-bold text-[var(--color-text-primary)]"
            >
              {renderInlineEmphasis(line.slice(3))}
            </h3>
          );
        }

        return <p key={index}>{renderInlineEmphasis(line)}</p>;
      })}
    </div>
  );
}

function formatScore(score: number): string {
  if (!Number.isFinite(score)) return "—";
  if (score <= 1) {
    return `${Math.round(score * 100)}%`;
  }
  return score.toFixed(2);
}

function formatConfidence(confidence: number): string {
  if (!Number.isFinite(confidence)) return "0%";
  const normalized = confidence <= 1 ? confidence * 100 : confidence;
  return `${Math.round(Math.min(100, Math.max(0, normalized)))}%`;
}

export function AssistantMessageCard({
  onSelectSuggestion,
}: AssistantMessageCardProps) {
  // Collapsible agent steps panel: strictly HIDDEN by default
  const [stepsOpen, setStepsOpen] = useState(false);

  const customMeta = useAuiState(
    (s) => s.message.metadata?.custom as AssistantMessageMetadata | undefined
  );

  const response = customMeta?.response;
  const configId = customMeta?.config;
  const error = customMeta?.error;

  const configMeta = RAG_CONFIGS.find((c) => c.id === configId);

  return (
    <MessagePrimitive.Root className="mx-auto w-full max-w-4xl">
      <div className="rounded-[12px] border border-[var(--color-border)] bg-white p-4 shadow-xs sm:p-5">
        {/* Card Header: Assistant Identity + Config + Verification Pill */}
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[var(--color-primary)] text-white">
              <Landmark className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-[var(--color-text-primary)]">
                  Trợ lý Hộ tịch
                </span>
                {configMeta && (
                  <span className="rounded-md border border-[var(--color-primary-border)] bg-[var(--color-primary-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-primary)]">
                    {configMeta.label}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Status & Confidence Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {error && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-danger-text)]">
                <AlertTriangle className="h-3.5 w-3.5" />
                Lỗi xử lý
              </span>
            )}

            {!error && response && response.refused && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-warning-text)]">
                <ShieldAlert className="h-3.5 w-3.5" />
                Từ chối suy đoán
              </span>
            )}

            {!error && response && !response.refused && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--color-success-border)] bg-[var(--color-success-bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-success-text)]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Có trích dẫn nguồn
              </span>
            )}

            {!error && response && (
              <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                Độ tin cậy: {formatConfidence(response.confidence)}
              </span>
            )}
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="rounded-[12px] border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] p-4 text-sm text-[var(--color-danger-text)]">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">
                  Không thể nhận phản hồi từ máy chủ API
                </p>
                <p className="mt-1 text-xs leading-relaxed opacity-90">
                  Chi tiết: {error}. Vui lòng kiểm tra dịch vụ backend tại{" "}
                  <code className="rounded bg-red-100 px-1 py-0.5 font-mono">
                    /api/health
                  </code>{" "}
                  và thử lại.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Refusal Banner (when refused === true) */}
        {!error && response?.refused && (
          <div
            role="status"
            className="mb-4 rounded-[12px] border border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] p-4 text-[var(--color-warning-text)]"
          >
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div className="flex-1">
                <h4 className="text-sm font-bold text-amber-950">
                  Không tìm thấy thông tin trong tài liệu hiện có
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-amber-900">
                  Để đảm bảo tính chính xác pháp lý và tránh ảo giác thông tin,
                  hệ thống không tự suy đoán nội dung ngoài cơ sở dữ liệu thủ
                  tục hộ tịch hiện có. Vui lòng thử đặt câu hỏi rõ tên thủ tục
                  hoặc chọn gợi ý dưới đây:
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  {REFUSAL_SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => onSelectSuggestion(suggestion)}
                      className="inline-flex items-center gap-1.5 rounded-[10px] border border-amber-300 bg-white px-3 py-1.5 text-left text-xs font-medium text-amber-950 transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-soft)] hover:text-[var(--color-primary)]"
                    >
                      <HelpCircle className="h-3.5 w-3.5 shrink-0 text-[var(--color-primary)]" />
                      <span>{suggestion}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Answer Content */}
        {!error && response?.answer ? (
          <FormattedAnswer text={response.answer} />
        ) : !error ? (
          <div className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
            <MessagePrimitive.Parts />
          </div>
        ) : null}

        {/* Citations List */}
        {!error && response && response.citations.length > 0 && (
          <div className="mt-5 border-t border-slate-100 pt-4">
            <div className="mb-2.5 flex items-center gap-2 text-xs font-bold tracking-wide text-[var(--color-text-primary)] uppercase">
              <BookOpen className="h-4 w-4 text-[var(--color-primary)]" />
              <span>
                Nguồn trích dẫn &amp; Căn cứ ({response.citations.length})
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {response.citations.map((citation, idx) => (
                <div
                  key={`${citation.sourceFile}-${citation.section}-${idx}`}
                  className="rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded bg-[var(--color-primary)] px-1.5 text-[11px] font-bold text-white">
                        {idx + 1}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-text-primary)]">
                        <FileText className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                        {citation.sourceFile}
                      </span>
                      {citation.section && (
                        <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-[var(--color-text-secondary)] ring-1 ring-slate-200">
                          {citation.section}
                        </span>
                      )}
                    </div>

                    <span className="rounded-md bg-[var(--color-primary-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-primary)]">
                      Điểm phù hợp: {formatScore(citation.score)}
                    </span>
                  </div>

                  {citation.snippet && (
                    <blockquote className="mt-2 border-l-2 border-[var(--color-primary)] pl-3 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                      “{citation.snippet}”
                    </blockquote>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Collapsible Agent Steps Panel ("Xem các bước đã kiểm tra" — hidden by default) */}
        {!error && response && (
          <div className="mt-4 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setStepsOpen((prev) => !prev)}
              aria-expanded={stepsOpen}
              className="flex w-full flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-3.5 py-2 text-left text-xs font-semibold text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-primary-border)] hover:bg-[var(--color-primary-soft)]/50 hover:text-[var(--color-primary)]"
            >
              <span className="inline-flex items-center gap-1.5">
                {stepsOpen ? (
                  <ChevronDown className="h-4 w-4 text-[var(--color-primary)]" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-[var(--color-primary)]" />
                )}
                <span>Xem các bước đã kiểm tra</span>
                <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200">
                  {response.steps.length} bước
                </span>
              </span>

              <span className="flex items-center gap-3 text-[11px] font-medium text-[var(--color-text-muted)]">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {response.totalDurationMs} ms
                </span>
                <span className="inline-flex items-center gap-1">
                  <Cpu className="h-3.5 w-3.5" />
                  {response.totalTokens} tokens
                </span>
              </span>
            </button>

            {stepsOpen && (
              <div className="mt-2.5 rounded-[10px] border border-[var(--color-border)] bg-slate-50/80 p-3.5">
                {/* Summary metrics bar */}
                <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                    <div className="text-[11px] text-slate-500">
                      Tổng thời gian
                    </div>
                    <div className="text-xs font-bold text-slate-900">
                      {response.totalDurationMs} ms
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                    <div className="text-[11px] text-slate-500">Tổng token</div>
                    <div className="text-xs font-bold text-slate-900">
                      {response.totalTokens}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                    <div className="text-[11px] text-slate-500">Độ tin cậy</div>
                    <div className="text-xs font-bold text-slate-900">
                      {formatConfidence(response.confidence)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                    <div className="text-[11px] text-slate-500">Trích dẫn</div>
                    <div className="text-xs font-bold text-slate-900">
                      {response.citations.length} nguồn
                    </div>
                  </div>
                </div>

                {/* Step Timeline */}
                {response.steps.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Không có nhật ký bước xử lý cho cấu hình này.
                  </p>
                ) : (
                  <ol className="space-y-2">
                    {response.steps.map((step, index) => (
                      <li
                        key={`${step.step}-${index}`}
                        className="flex items-start justify-between gap-3 rounded-lg border border-slate-200/80 bg-white px-3 py-2.5 text-xs"
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-soft)] text-[11px] font-bold text-[var(--color-primary)]">
                            {index + 1}
                          </span>
                          <div>
                            <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                              <Layers className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                              <span>{step.step}</span>
                            </div>
                            {step.detail && (
                              <p className="mt-0.5 leading-relaxed text-slate-600">
                                {step.detail}
                              </p>
                            )}
                          </div>
                        </div>

                        <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700">
                          {step.durationMs} ms
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </MessagePrimitive.Root>
  );
}

"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, Clock, Cpu, FileText } from "lucide-react";
import {
  RAG_CONFIGS,
  type ChatResponse,
  type RagConfigId,
} from "@/types/rag";

interface VerificationSidePanelProps {
  response?: ChatResponse;
  configId?: RagConfigId;
  isRunning: boolean;
}

function formatConfidence(confidence: number): string {
  if (!Number.isFinite(confidence)) return "0%";
  const normalized = confidence <= 1 ? confidence * 100 : confidence;
  return `${Math.round(Math.min(100, Math.max(0, normalized)))}%`;
}

/**
 * Right white panel in the 2-column Chat layout.
 * Matches Figma WEB 02 (Mo rong), FIX 2 - WEB Chat khai sinh (sua), and WEB 05 - Khong tim thay.
 * Technical agent steps are collapsed by default per thesis & Figma FIX 2 requirements.
 */
export function VerificationSidePanel({
  response,
  configId,
  isRunning,
}: VerificationSidePanelProps) {
  const [techStepsOpen, setTechStepsOpen] = useState(false);

  const configMeta = RAG_CONFIGS.find((c) => c.id === configId);

  return (
    <aside className="flex flex-col rounded-[12px] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] lg:sticky lg:top-[92px] lg:max-h-[calc(100vh-148px)] lg:overflow-y-auto">
      {/* Loading state */}
      {isRunning && (
        <div className="space-y-3">
          <h2 className="text-[16px] font-bold text-[var(--color-text-primary)]">
            Đang kiểm tra cho bạn…
          </h2>
          <div className="space-y-2 text-[13px] text-[var(--color-text-secondary)]">
            <p>• Phân loại ý định câu hỏi (Intent Router)</p>
            <p>• Truy xuất Hybrid Search + cơ sở dữ liệu Hộ tịch</p>
            <p>• Đối chiếu từng phát ngôn với trích dẫn gốc</p>
          </div>
        </div>
      )}

      {/* Idle state (no response yet) */}
      {!isRunning && !response && (
        <div className="space-y-4">
          <h2 className="text-[16px] font-bold text-[var(--color-text-primary)]">
            Mình sẽ kiểm tra cho bạn
          </h2>
          <ul className="space-y-2.5 text-[13px] text-[var(--color-text-secondary)]">
            <li>✓ Xác định đúng lĩnh vực thủ tục hộ tịch</li>
            <li>✓ Tìm trong 50 thủ tục &amp; văn bản pháp luật chính thức</li>
            <li>✓ Tra cứu chính xác lệ phí và thời hạn từ cơ sở dữ liệu</li>
            <li>✓ Kiểm chứng trích dẫn trước khi trả lời</li>
          </ul>

          <div className="border-t border-slate-100 pt-4">
            <p className="text-[13px] font-bold text-[var(--color-success-text)]">
              Mình không đoán
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-[var(--color-text-muted)]">
              Mình chỉ trả lời theo tài liệu chính thức. Nếu câu hỏi nằm ngoài
              tài liệu, hệ thống sẽ từ chối rõ ràng.
            </p>
          </div>
        </div>
      )}

      {/* Refusal state (Figma WEB 05) */}
      {!isRunning && response && response.refused && (
        <div className="space-y-4">
          <h2 className="text-[16px] font-bold text-[var(--color-text-primary)]">
            Mình đã kiểm tra cho bạn
          </h2>

          <ul className="space-y-2 text-[13px] text-[var(--color-text-secondary)]">
            <li>✓ Ngoài phạm vi hộ tịch hoặc thiếu căn cứ</li>
            <li>✓ Không có trong 50 thủ tục hộ tịch đã nạp</li>
            <li>✓ Không có trích dẫn xác thực trong tài liệu</li>
          </ul>

          <div className="border-t border-slate-100 pt-4">
            <p className="text-[13px] font-bold text-[var(--color-success-text)]">
              Mình không đoán
            </p>
            <p className="mt-1 text-[12px] text-[var(--color-text-muted)]">
              Mình chỉ trả lời theo tài liệu chính thức.
            </p>
          </div>
        </div>
      )}

      {/* Answered state (Figma FIX 2 + WEB 02 Mo rong) */}
      {!isRunning && response && !response.refused && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[16px] font-bold text-[var(--color-text-primary)]">
              Đã đối chiếu với nguồn
            </h2>
            <span className="rounded-full bg-[var(--color-success-bg)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--color-success-text)]">
              Tin cậy {formatConfidence(response.confidence)}
            </span>
          </div>

          <ul className="space-y-2.5 text-[13px] font-medium text-[var(--color-text-primary)]">
            <li>✓ Đúng lĩnh vực hộ tịch</li>
            <li>✓ Tìm trong tài liệu chính thức</li>
            <li>
              ✓ Nguồn:{" "}
              {response.citations.length > 0
                ? response.citations
                    .map((c) => c.sourceFile)
                    .slice(0, 2)
                    .join(", ")
                : "dichvucong.gov.vn"}
            </li>
            <li>
              ✓ Đã kiểm chứng {response.citations.length} trích dẫn căn cứ
            </li>
          </ul>

          {/* Compact citation snippets preview */}
          {response.citations.length > 0 && (
            <div className="space-y-2 border-t border-slate-100 pt-3">
              <div className="text-[12px] font-bold text-[var(--color-text-muted)]">
                Tài liệu đối chiếu ({response.citations.length})
              </div>
              {response.citations.slice(0, 3).map((cit, i) => (
                <div
                  key={`${cit.sourceFile}-${i}`}
                  className="rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-3 py-2 text-[12px]"
                >
                  <div className="flex items-center gap-1.5 font-semibold text-[var(--color-text-primary)]">
                    <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--color-primary)]" />
                    <span className="truncate">{cit.sourceFile}</span>
                  </div>
                  {cit.section && (
                    <div className="mt-0.5 text-[11px] text-[var(--color-primary)]">
                      Mục: {cit.section}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Trust note */}
          <div className="border-t border-slate-100 pt-3">
            <p className="text-[13px] font-bold text-[var(--color-success-text)]">
              Mình không đoán
            </p>
            <p className="mt-0.5 text-[12px] text-[var(--color-text-muted)]">
              Mình chỉ trả lời theo tài liệu chính thức.
            </p>
          </div>
        </div>
      )}

      {/* Collapsible Technical Steps Panel — HIDDEN by default per Figma FIX 2 */}
      {!isRunning && response && (
        <div className="mt-5 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => setTechStepsOpen((prev) => !prev)}
            aria-expanded={techStepsOpen}
            className="flex w-full items-center justify-between rounded-[12px] bg-[var(--color-surface-canvas)] px-4 py-2.5 text-left text-[12px] font-medium text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary-soft)]"
          >
            <span>
              {techStepsOpen
                ? "Xem các bước kỹ thuật (đang mở)"
                : `Xem các bước kỹ thuật › (đã thu gọn • ${response.steps.length} bước)`}
            </span>
            {techStepsOpen ? (
              <ChevronDown className="h-4 w-4 shrink-0" />
            ) : (
              <ChevronRight className="h-4 w-4 shrink-0" />
            )}
          </button>

          {techStepsOpen && (
            <div className="mt-3 space-y-3">
              {/* Latency, tokens, config metrics */}
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-3 py-2">
                  <div className="flex items-center gap-1 text-[var(--color-text-muted)]">
                    <Clock className="h-3 w-3" />
                    <span>Thời gian</span>
                  </div>
                  <div className="mt-0.5 font-bold text-[var(--color-text-primary)]">
                    {response.totalDurationMs} ms
                  </div>
                </div>
                <div className="rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-3 py-2">
                  <div className="flex items-center gap-1 text-[var(--color-text-muted)]">
                    <Cpu className="h-3 w-3" />
                    <span>Tokens</span>
                  </div>
                  <div className="mt-0.5 font-bold text-[var(--color-text-primary)]">
                    {response.totalTokens}
                  </div>
                </div>
              </div>

              {configMeta && (
                <div className="text-[11px] text-[var(--color-text-muted)]">
                  Cấu hình: <strong className="text-[var(--color-text-primary)]">{configMeta.label}</strong>
                </div>
              )}

              {/* Step list */}
              {response.steps.length === 0 ? (
                <p className="text-[12px] text-[var(--color-text-muted)]">
                  Không có nhật ký bước xử lý cho cấu hình này.
                </p>
              ) : (
                <ol className="space-y-2">
                  {response.steps.map((step, idx) => (
                    <li
                      key={`${step.step}-${idx}`}
                      className="rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-2.5 text-[12px]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--color-text-primary)]">
                          {idx + 1}. {step.step}
                        </span>
                        <span className="font-mono text-[11px] text-[var(--color-text-muted)]">
                          {step.durationMs} ms
                        </span>
                      </div>
                      {step.detail && (
                        <p className="mt-1 leading-relaxed text-[var(--color-text-secondary)]">
                          {step.detail}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}
        </div>
      )}
    </aside>
  );
}

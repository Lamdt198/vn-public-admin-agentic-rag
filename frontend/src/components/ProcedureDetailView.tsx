"use client";

import { useState } from "react";
import { ChevronLeft } from "lucide-react";
import type { ProcedureItem } from "@/lib/procedures";

interface ProcedureDetailViewProps {
  procedure: ProcedureItem;
  onBackToList: () => void;
  onAskAboutProcedure: (question: string) => void;
}

/**
 * Matches Figma WEB 04 - Chi tiet thu tuc (Mo rong):
 * 2-column layout with Thành phần hồ sơ + expandable Trình tự + full-width CTA on left,
 * and 3 stacked metadata cards (Lệ phí, Thời hạn giải quyết, Văn bản căn cứ) on right.
 */
export function ProcedureDetailView({
  procedure,
  onBackToList,
  onAskAboutProcedure,
}: ProcedureDetailViewProps) {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="mx-auto w-full max-w-[1360px] px-4 pt-6 pb-12 sm:px-6 lg:px-8">
      {/* Breadcrumb back button */}
      <button
        type="button"
        onClick={onBackToList}
        className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--color-primary)] hover:underline"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        <span>Danh sách • {procedure.code}</span>
      </button>

      {/* Title & metadata line */}
      <div className="mt-2 mb-6">
        <h1 className="text-[22px] font-bold text-[var(--color-text-primary)]">
          {procedure.title}
        </h1>
        <p className="mt-1 text-[13px] text-[var(--color-text-muted)]">
          Hộ tịch • {procedure.agency} • Mã {procedure.code} •{" "}
          {procedure.legalBasis}
        </p>
      </div>

      {/* 2-Column Content Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_440px]">
        {/* Left column: Thành phần hồ sơ + CTA + Source */}
        <div className="space-y-4">
          <div className="rounded-[12px] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <h2 className="text-[16px] font-bold text-[var(--color-text-primary)]">
              Thành phần hồ sơ
            </h2>

            <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-[14px] leading-relaxed text-[var(--color-text-secondary)]">
              {procedure.documents.map((doc) => (
                <li key={doc}>{doc}</li>
              ))}
            </ol>

            {procedure.note && (
              <p className="mt-3 text-[14px] leading-relaxed text-[var(--color-text-secondary)]">
                {procedure.note}
              </p>
            )}

            {expanded && (
              <div className="mt-5 border-t border-slate-100 pt-4 text-[13px] leading-relaxed text-[var(--color-text-secondary)]">
                <span className="font-semibold text-[var(--color-text-primary)]">
                  Trình tự:{" "}
                </span>
                {procedure.stepsText}
              </div>
            )}

            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="mt-4 inline-flex items-center text-[13px] font-medium text-[var(--color-primary)] hover:underline"
            >
              {expanded ? "Thu gọn ▴" : "Xem thêm ▾"}
            </button>
          </div>

          {/* Primary full-width CTA */}
          <button
            type="button"
            onClick={() => onAskAboutProcedure(procedure.sampleQuestion)}
            className="flex h-[52px] w-full items-center justify-center rounded-[12px] bg-[var(--color-primary)] px-6 text-[14px] font-bold text-white transition-colors hover:bg-[var(--color-primary-hover)]"
          >
            Hỏi trợ lý về thủ tục này
          </button>

          <p className="text-[12px] text-[var(--color-text-muted)]">
            Nguồn: dichvucong.gov.vn • thutuc.dichvucong.gov.vn • Mã{" "}
            {procedure.dvcCode} • {procedure.legalBasis}
          </p>
        </div>

        {/* Right column: 3 Stacked Info Cards */}
        <div className="space-y-4">
          {/* Lệ phí */}
          <div className="rounded-[12px] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="text-[12px] text-[var(--color-text-muted)]">
              Lệ phí
            </div>
            <div className="mt-1.5 text-[16px] font-bold text-[var(--color-success-text)]">
              {procedure.feeText}
            </div>
          </div>

          {/* Thời hạn giải quyết */}
          <div className="rounded-[12px] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="text-[12px] text-[var(--color-text-muted)]">
              Thời hạn giải quyết
            </div>
            <div className="mt-1.5 text-[16px] font-bold leading-snug text-[var(--color-text-primary)]">
              {procedure.processingTimeText}
            </div>
          </div>

          {/* Văn bản căn cứ */}
          <div className="rounded-[12px] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="text-[12px] text-[var(--color-text-muted)]">
              Văn bản căn cứ
            </div>
            <div className="mt-1.5 text-[13px] font-bold text-[var(--color-primary)]">
              {procedure.legalBasis}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

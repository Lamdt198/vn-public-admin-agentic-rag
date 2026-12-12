"use client";

import { type FormEvent } from "react";
import { ChevronRight, MessageSquare, Search } from "lucide-react";
import type { ProcedureItem } from "@/lib/procedures";

interface ProcedureListViewProps {
  procedures: ProcedureItem[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectProcedure: (procedure: ProcedureItem) => void;
  onAskAssistant: (question?: string) => void;
}

/**
 * Matches Figma WEB 03 - Danh sach thu tuc:
 * Header title + search input + 2-column grid of HT-01..HT-08 cards.
 */
export function ProcedureListView({
  procedures,
  searchQuery,
  onSearchChange,
  onSelectProcedure,
  onAskAssistant,
}: ProcedureListViewProps) {
  const normalized = searchQuery.trim().toLowerCase();

  const filtered = normalized
    ? procedures.filter(
        (p) =>
          p.title.toLowerCase().includes(normalized) ||
          p.shortTitle.toLowerCase().includes(normalized) ||
          p.subtitle.toLowerCase().includes(normalized) ||
          p.code.toLowerCase().includes(normalized) ||
          p.legalBasis.toLowerCase().includes(normalized)
      )
    : procedures;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
  };

  return (
    <div className="mx-auto w-full max-w-[1360px] px-4 pt-7 pb-12 sm:px-6 lg:px-8">
      <div className="mb-5">
        <h1 className="text-[22px] font-bold text-[var(--color-text-primary)]">
          Danh sách 50 thủ tục hộ tịch
        </h1>
        <p className="mt-1 text-[13px] text-[var(--color-text-muted)]">
          50 thủ tục hộ tịch tại UBND cấp xã (hiển thị {filtered.length} thủ tục
          tiêu biểu trong bộ thí điểm)
        </p>
      </div>

      {/* Search bar */}
      <form
        onSubmit={handleSubmit}
        className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-stretch"
      >
        <div className="gov-input-focus flex h-[52px] flex-1 max-w-[800px] items-center gap-2.5 rounded-[12px] border border-[var(--color-primary-border)] bg-white px-4">
          <Search
            className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm trong hộ tịch… (ví dụ: khai sinh, kết hôn, trích lục)"
            aria-label="Tìm trong danh sách thủ tục hộ tịch"
            className="h-full w-full bg-transparent text-[14px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          className="inline-flex h-[52px] items-center justify-center rounded-[12px] bg-[var(--color-primary)] px-7 text-[14px] font-bold text-white transition-colors hover:bg-[var(--color-primary-hover)] sm:w-[140px]"
        >
          Tìm kiếm
        </button>
      </form>

      {/* 2-column grid of procedure cards */}
      {filtered.length === 0 ? (
        <div className="rounded-[12px] border border-[var(--color-border)] bg-white p-8 text-center">
          <p className="text-[15px] font-bold text-[var(--color-text-primary)]">
            Không tìm thấy thủ tục khớp với “{searchQuery}”
          </p>
          <p className="mt-1.5 text-[13px] text-[var(--color-text-muted)]">
            Bạn có thể thử từ khóa khác hoặc hỏi trực tiếp trợ lý Agentic RAG.
          </p>
          <button
            type="button"
            onClick={() => onAskAssistant(searchQuery)}
            className="mt-4 inline-flex items-center gap-2 rounded-[12px] bg-[var(--color-primary)] px-5 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-[var(--color-primary-hover)]"
          >
            <MessageSquare className="h-4 w-4" aria-hidden="true" />
            <span>Hỏi trợ lý về “{searchQuery}”</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((proc) => (
            <button
              key={proc.id}
              type="button"
              onClick={() => onSelectProcedure(proc)}
              className="group flex items-center gap-4 rounded-[12px] border border-transparent bg-white p-5 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-[var(--color-primary-border)] hover:shadow-sm"
            >
              {/* HT-01..HT-08 code tile */}
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[12px] bg-[var(--color-primary-soft)] text-[11px] font-bold text-[var(--color-primary)]">
                {proc.code}
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="truncate text-[15px] font-bold text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)]">
                  {proc.title}
                </h2>
                <p className="mt-1 truncate text-[12px] text-[var(--color-text-muted)]">
                  {proc.subtitle}
                </p>
                <div className="mt-2 inline-flex items-center gap-1 text-[12px] font-medium text-[var(--color-primary)]">
                  <span>
                    Hộ tịch • {proc.agency} • Xem chi tiết
                  </span>
                  <ChevronRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

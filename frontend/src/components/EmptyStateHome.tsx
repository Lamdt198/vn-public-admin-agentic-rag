"use client";

import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  Baby,
  BadgeCheck,
  ChevronRight,
  Copy,
  FileMinus,
  HeartHandshake,
  PenLine,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  HOME_SERVICE_GROUP_IDS,
  type ProcedureIconName,
  type ProcedureItem,
} from "@/lib/procedures";

interface EmptyStateHomeProps {
  procedures: ProcedureItem[];
  onSearchProcedures: (query: string) => void;
  onAskAssistant: (question?: string) => void;
  onSelectProcedure: (procedure: ProcedureItem) => void;
}

function ProcedureIcon({ icon }: { icon: ProcedureIconName }) {
  const cls = "h-4 w-4 text-white";
  switch (icon) {
    case "baby":
      return <Baby className={cls} aria-hidden="true" />;
    case "file-minus":
      return <FileMinus className={cls} aria-hidden="true" />;
    case "heart-handshake":
      return <HeartHandshake className={cls} aria-hidden="true" />;
    case "pen-line":
      return <PenLine className={cls} aria-hidden="true" />;
    case "copy":
      return <Copy className={cls} aria-hidden="true" />;
    case "badge-check":
      return <BadgeCheck className={cls} aria-hidden="true" />;
    case "shield-check":
      return <ShieldCheck className={cls} aria-hidden="true" />;
    case "users":
      return <Users className={cls} aria-hidden="true" />;
  }
}

/**
 * Matches Figma WEB 01 - Trang chu + FIX 4 - WEB Header + FIX 6 - WEB Search da sua.
 */
export function EmptyStateHome({
  procedures,
  onSearchProcedures,
  onAskAssistant,
  onSelectProcedure,
}: EmptyStateHomeProps) {
  const [query, setQuery] = useState("");

  const serviceGroups = HOME_SERVICE_GROUP_IDS.map((id) =>
    procedures.find((p) => p.id === id)
  ).filter((p): p is ProcedureItem => Boolean(p));

  const popularProcedures = procedures.filter((p) => p.isPopular);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearchProcedures(query.trim());
  };

  const handleAskClick = () => {
    const trimmed = query.trim();
    if (trimmed) {
      onAskAssistant(trimmed);
    } else {
      onAskAssistant();
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 pt-8 pb-12 sm:px-6 lg:px-8 lg:pt-10">
      {/* Hero Section (Figma WEB 01 + FIX 6) */}
      <section className="mb-9">
        <h1 className="text-[24px] font-bold tracking-tight text-[var(--color-text-primary)] sm:text-[28px]">
          Hỏi thủ tục hành chính bằng tiếng Việt
        </h1>
        <p className="mt-1.5 text-[14px] text-[var(--color-text-muted)] sm:text-[15px]">
          50 thủ tục hộ tịch • Trả lời kèm trích dẫn từ dichvucong.gov.vn
        </p>

        {/* Dual Action Search Bar (Figma FIX 4 + FIX 6) */}
        <form
          onSubmit={handleSearchSubmit}
          className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-stretch"
        >
          <div className="gov-input-focus flex h-[54px] flex-1 items-center gap-2.5 rounded-[12px] border border-[var(--color-primary-border)] bg-white px-4 transition-all">
            <Search
              className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm thủ tục hộ tịch: khai sinh, kết hôn…"
              aria-label="Tìm thủ tục hộ tịch"
              className="h-full w-full bg-transparent text-[14px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none"
            />
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              className="inline-flex h-[54px] flex-1 items-center justify-center rounded-[12px] bg-[var(--color-primary)] px-6 text-[14px] font-bold text-white transition-colors hover:bg-[var(--color-primary-hover)] sm:w-[140px] sm:flex-none"
            >
              Tìm kiếm
            </button>

            <button
              type="button"
              onClick={handleAskClick}
              className="gov-input-focus inline-flex h-[54px] flex-1 items-center justify-center gap-1.5 rounded-[12px] border border-[var(--color-primary-border)] bg-white px-5 text-[14px] font-bold text-[var(--color-primary)] transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-soft)] sm:w-[190px] sm:flex-none"
            >
              <span>Hỏi trợ lý</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </form>

        <p className="mt-2.5 text-[13px] text-[var(--color-text-secondary)]">
          Biết tên thủ tục thì tìm kiếm. Nếu chưa rõ cần làm gì, hãy hỏi trợ lý.
        </p>
      </section>

      {/* Nhóm dịch vụ — 4x2 Grid (Figma WEB 01) */}
      <section aria-labelledby="service-groups-heading" className="mb-9">
        <div className="mb-3.5 flex items-center justify-between">
          <h2
            id="service-groups-heading"
            className="text-[18px] font-bold text-[var(--color-text-primary)]"
          >
            Nhóm dịch vụ
          </h2>
          <button
            type="button"
            onClick={() => onSearchProcedures("")}
            className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--color-primary)] hover:underline"
          >
            <span>Xem danh sách 50 thủ tục</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-2 md:grid-cols-4">
          {serviceGroups.map((proc) => (
            <button
              key={proc.id}
              type="button"
              onClick={() => onSelectProcedure(proc)}
              className="group flex items-center gap-3.5 rounded-[12px] border border-transparent bg-white p-4 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-[var(--color-primary-border)] hover:shadow-sm"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] transition-transform group-hover:scale-105">
                <ProcedureIcon icon={proc.icon} />
              </div>
              <div className="min-w-0">
                <div className="truncate text-[14px] font-semibold text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)]">
                  {proc.shortTitle}
                </div>
                <div className="mt-0.5 text-[12px] text-[var(--color-text-muted)]">
                  Hộ tịch
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Thủ tục phổ biến — 3 Cards (Figma WEB 01) */}
      <section aria-labelledby="popular-procedures-heading">
        <h2
          id="popular-procedures-heading"
          className="mb-3.5 text-[18px] font-bold text-[var(--color-text-primary)]"
        >
          Thủ tục phổ biến
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {popularProcedures.map((proc) => (
            <button
              key={proc.id}
              type="button"
              onClick={() => onSelectProcedure(proc)}
              className="group flex flex-col justify-between rounded-[12px] border border-transparent bg-white p-5 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-[var(--color-primary-border)] hover:shadow-sm"
            >
              <div>
                <h3 className="text-[14px] font-semibold text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)]">
                  {proc.popularTitle ?? proc.title}
                </h3>
                {/* WCAG >= 4.5:1 green #065F46 per Figma FIX 5 */}
                <p className="mt-1.5 text-[12px] font-medium text-[var(--color-success-text)]">
                  {proc.popularBadge ?? proc.feeText}
                </p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--color-primary)]">
                <span>Xem chi tiết</span>
                <ChevronRight
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

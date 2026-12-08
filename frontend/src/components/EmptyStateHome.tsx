"use client";

import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  Baby,
  BadgeCheck,
  BookOpenCheck,
  Copy,
  FileMinus,
  HeartHandshake,
  PenLine,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { POPULAR_PROCEDURES, type PopularProcedure } from "@/lib/procedures";
import { RAG_CONFIGS, type RagConfigId } from "@/types/rag";

interface EmptyStateHomeProps {
  selectedConfig: RagConfigId;
  onSubmitQuestion: (question: string) => void;
  isRunning: boolean;
}

function ProcedureIcon({ icon }: { icon: PopularProcedure["icon"] }) {
  const cls = "h-5 w-5 text-[var(--color-primary)]";
  switch (icon) {
    case "baby":
      return <Baby className={cls} />;
    case "file-minus":
      return <FileMinus className={cls} />;
    case "heart-handshake":
      return <HeartHandshake className={cls} />;
    case "pen-line":
      return <PenLine className={cls} />;
    case "copy":
      return <Copy className={cls} />;
    case "badge-check":
      return <BadgeCheck className={cls} />;
    case "shield-check":
      return <ShieldCheck className={cls} />;
    case "users":
      return <Users className={cls} />;
  }
}

export function EmptyStateHome({
  selectedConfig,
  onSubmitQuestion,
  isRunning,
}: EmptyStateHomeProps) {
  const [query, setQuery] = useState("");
  const activeConfig =
    RAG_CONFIGS.find((c) => c.id === selectedConfig) ?? RAG_CONFIGS[0];

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed || isRunning) return;
    setQuery("");
    onSubmitQuestion(trimmed);
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8 sm:px-6 sm:py-10">
      {/* Hero Banner & Large Question Prompt */}
      <section className="relative overflow-hidden rounded-[12px] border border-[var(--color-primary-border)] bg-gradient-to-br from-[#0B4F9C] via-[#0E5BB0] to-[#083D7A] p-6 text-white shadow-sm sm:p-8">
        <div className="relative z-10 mx-auto max-w-3xl text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-medium text-blue-50">
            <BookOpenCheck className="h-3.5 w-3.5 text-amber-300" />
            <span>
              Cơ sở dữ liệu 50 thủ tục Hộ tịch &amp; Văn bản quy phạm pháp luật
            </span>
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Tra cứu Thủ tục Hành chính Hộ tịch
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-blue-100 sm:text-base">
            Đặt câu hỏi về hồ sơ, lệ phí, thời hạn giải quyết hoặc căn cứ pháp
            lý. Mọi câu trả lời đều trích dẫn nguồn và từ chối suy đoán khi
            thiếu tài liệu xác thực.
          </p>

          {/* Large Search / Question Prompt */}
          <form onSubmit={handleSubmit} className="mt-6">
            <div className="flex flex-col gap-2 rounded-[12px] bg-white p-2 shadow-lg ring-1 ring-white/20 sm:flex-row sm:items-center">
              <div className="flex flex-1 items-center gap-2.5 px-2.5">
                <Search className="h-5 w-5 shrink-0 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  disabled={isRunning}
                  placeholder="Ví dụ: Đăng ký khai sinh cho con cần những giấy tờ gì và lệ phí bao nhiêu?"
                  aria-label="Nhập câu hỏi về thủ tục hộ tịch"
                  className="w-full bg-transparent py-2.5 text-sm text-[var(--color-text-primary)] placeholder:text-slate-400 focus:outline-none sm:text-base"
                />
              </div>
              <button
                type="submit"
                disabled={isRunning || !query.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-[10px] bg-[var(--color-primary)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                <span>Hỏi trợ lý</span>
              </button>
            </div>
          </form>

          {/* Current Config Info Strip */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-blue-100">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-medium text-white">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Cấu hình đang chọn: {activeConfig.label}
            </span>
            <span className="text-blue-200">{activeConfig.description}</span>
          </div>
        </div>
      </section>

      {/* 8 Popular Civil Status Procedures Grid */}
      <section aria-labelledby="popular-procedures-heading">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h3
              id="popular-procedures-heading"
              className="text-base font-bold text-[var(--color-text-primary)] sm:text-lg"
            >
              8 Thủ tục Hộ tịch phổ biến
            </h3>
            <p className="mt-0.5 text-xs text-[var(--color-text-muted)] sm:text-sm">
              Chọn một thủ tục bên dưới để gửi câu hỏi mẫu ngay lập tức
            </p>
          </div>
          <span className="hidden rounded-full border border-[var(--color-border)] bg-white px-3 py-1 text-xs font-medium text-[var(--color-text-muted)] sm:inline-block">
            Luật Hộ tịch 2014 · NĐ 123/2015 · TT 04/2020
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {POPULAR_PROCEDURES.map((proc) => (
            <button
              key={proc.id}
              type="button"
              disabled={isRunning}
              onClick={() => onSubmitQuestion(proc.sampleQuestion)}
              className="group flex flex-col justify-between rounded-[12px] border border-[var(--color-border)] bg-white p-4 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-[var(--color-primary)] hover:shadow-md focus:ring-2 focus:ring-[var(--color-primary)]/25 focus:outline-none disabled:opacity-60"
            >
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[var(--color-primary-soft)] transition-colors group-hover:bg-[#dceafb]">
                    <ProcedureIcon icon={proc.icon} />
                  </div>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                    {proc.code}
                  </span>
                </div>

                <h4 className="text-sm font-bold text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)]">
                  {proc.title}
                </h4>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--color-text-muted)]">
                  {proc.subtitle}
                </p>
              </div>

              <div className="mt-3.5 flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)]">
                <span>Hỏi ngay</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

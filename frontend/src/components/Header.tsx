"use client";

import {
  ChevronDown,
  Home,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Search,
  Server,
  SlidersHorizontal,
} from "lucide-react";
import {
  RAG_CONFIGS,
  type AppView,
  type HealthResponse,
  type RagConfigId,
} from "@/types/rag";

export type HealthState =
  | { kind: "loading" }
  | { kind: "online"; data: HealthResponse }
  | { kind: "offline"; error: string };

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  selectedConfig: RagConfigId;
  onConfigChange: (config: RagConfigId) => void;
  onResetChat: () => void;
  health: HealthState;
  isRefreshingHealth: boolean;
  onRefreshHealth: () => void;
}

export function Header({
  activeView,
  onNavigate,
  selectedConfig,
  onConfigChange,
  onResetChat,
  health,
  isRefreshingHealth,
  onRefreshHealth,
}: HeaderProps) {
  const activeConfig =
    RAG_CONFIGS.find((c) => c.id === selectedConfig) ?? RAG_CONFIGS[0];

  const isProceduresActive =
    activeView === "procedures" || activeView === "detail";

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-white/95 backdrop-blur-sm">
      {/* Top 4px primary accent bar (Figma WEB 03/04/05 & FIX 4/6) */}
      <div className="h-[4px] w-full bg-[var(--color-primary)]" />

      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Left: Brand Identity */}
        <button
          type="button"
          onClick={() => onNavigate("home")}
          className="flex min-w-0 items-center gap-3 text-left transition-opacity hover:opacity-90"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--color-primary)] text-base font-bold text-white shadow-xs">
            <span aria-hidden="true">◆</span>
          </div>
          <div className="min-w-0">
            <div className="truncate text-[15px] font-bold tracking-tight text-[var(--color-text-primary)] sm:text-[16px]">
              Trợ lý Dịch vụ công
            </div>
            <p className="truncate text-[11px] text-[var(--color-text-muted)] sm:text-[12px]">
              Trả lời từ tài liệu chính thức — Lĩnh vực Hộ tịch, UBND cấp xã
            </p>
          </div>
        </button>

        {/* Center: Primary Navigation Tabs (Desktop — matches WEB 01) */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden items-center gap-1 lg:flex"
        >
          <button
            type="button"
            onClick={() => onNavigate("home")}
            className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-2 text-[13px] transition-colors ${
              activeView === "home"
                ? "bg-[var(--color-primary-soft)] font-bold text-[var(--color-primary)]"
                : "font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-canvas)] hover:text-[var(--color-primary)]"
            }`}
          >
            <Home className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Trang chủ</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("procedures")}
            className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-2 text-[13px] transition-colors ${
              isProceduresActive
                ? "bg-[var(--color-primary-soft)] font-bold text-[var(--color-primary)]"
                : "font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-canvas)] hover:text-[var(--color-primary)]"
            }`}
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tra cứu</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("chat")}
            className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-2 text-[13px] transition-colors ${
              activeView === "chat"
                ? "bg-[var(--color-primary-soft)] font-bold text-[var(--color-primary)]"
                : "font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-canvas)] hover:text-[var(--color-primary)]"
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Chat</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("status")}
            className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-2 text-[13px] transition-colors ${
              activeView === "status"
                ? "bg-[var(--color-primary-soft)] font-bold text-[var(--color-primary)]"
                : "font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-canvas)] hover:text-[var(--color-primary)]"
            }`}
          >
            <Server className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Hệ thống</span>
          </button>
        </nav>

        {/* Right Controls: Live Status Pill + RAG Config + Hỏi trợ lý + Hỏi mới */}
        <div className="flex shrink-0 items-center gap-2">
          {/* Online status pill (Figma WEB 03/04/05 & FIX 5: #065F46 text on #ECFDF5, #00A651 dot) */}
          <div className="hidden items-center gap-1.5 rounded-[12px] bg-[var(--color-success-bg)] px-3 py-1.5 text-[12px] font-bold text-[var(--color-success-text)] sm:inline-flex">
            <button
              type="button"
              onClick={() => onNavigate("status")}
              className="inline-flex items-center gap-1.5"
              title={
                health.kind === "online"
                  ? `API: ${health.data.status} | DB: ${health.data.database ?? "unknown"} | Mode: ${health.data.mode ?? "unknown"}`
                  : health.kind === "offline"
                    ? `API ngoại tuyến: ${health.error}`
                    : "Đang kiểm tra kết nối..."
              }
            >
              {health.kind === "online" && (
                <>
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-status-dot)]" />
                  <span>Trực tuyến</span>
                </>
              )}
              {health.kind === "loading" && (
                <>
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-slate-400" />
                  <span className="text-[var(--color-text-muted)]">
                    Đang kiểm tra…
                  </span>
                </>
              )}
              {health.kind === "offline" && (
                <>
                  <span className="h-2.5 w-2.5 rounded-full bg-red-600" />
                  <span className="text-[var(--color-danger-text)]">
                    Ngoại tuyến
                  </span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onRefreshHealth}
              aria-label="Kiểm tra lại kết nối máy chủ"
              className="ml-0.5 rounded p-0.5 text-[var(--color-success-text)]/70 transition-colors hover:bg-emerald-200/50 hover:text-[var(--color-success-text)]"
            >
              <RefreshCw
                className={`h-3 w-3 ${isRefreshingHealth ? "animate-spin" : ""}`}
              />
            </button>
          </div>

          {/* RAG Config Selector (compact on desktop, full in Hệ thống tab on mobile) */}
          <div className="relative hidden items-center xl:flex">
            <SlidersHorizontal
              className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--color-primary)]"
              aria-hidden="true"
            />
            <select
              id="rag-config-select"
              aria-label="Chọn cấu hình mô hình RAG"
              value={selectedConfig}
              onChange={(e) => onConfigChange(e.target.value as RagConfigId)}
              title={activeConfig.description}
              className="gov-input-focus h-9 appearance-none rounded-[12px] border border-[var(--color-primary-border)] bg-[var(--color-primary-soft)] py-1 pr-7 pl-8 text-[12px] font-bold text-[var(--color-primary)] transition-colors hover:border-[var(--color-primary)]"
            >
              {RAG_CONFIGS.map((cfg) => (
                <option key={cfg.id} value={cfg.id}>
                  {cfg.shortLabel}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-[var(--color-primary)]"
              aria-hidden="true"
            />
          </div>

          {/* Primary soft pill: Hỏi trợ lý (Figma WEB 03/04/05) */}
          <button
            type="button"
            onClick={() => onNavigate("chat")}
            className="hidden h-9 items-center justify-center rounded-[12px] bg-[var(--color-primary-soft)] px-3.5 text-[12px] font-bold text-[var(--color-primary)] transition-colors hover:bg-[#dceafb] md:inline-flex"
          >
            Hỏi trợ lý
          </button>

          {/* Reset button: Hỏi mới */}
          <button
            type="button"
            onClick={onResetChat}
            className="inline-flex h-9 items-center gap-1 rounded-[12px] border border-[var(--color-border)] bg-white px-3 text-[12px] font-bold text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-primary-border)] hover:text-[var(--color-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Hỏi mới</span>
          </button>
        </div>
      </div>
    </header>
  );
}

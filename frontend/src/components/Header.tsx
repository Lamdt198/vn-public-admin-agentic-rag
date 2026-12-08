"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ChevronDown,
  Database,
  Landmark,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import { fetchHealth } from "@/lib/api";
import {
  RAG_CONFIGS,
  type HealthResponse,
  type RagConfigId,
} from "@/types/rag";

interface HeaderProps {
  selectedConfig: RagConfigId;
  onConfigChange: (config: RagConfigId) => void;
  hasMessages: boolean;
  onResetChat: () => void;
}

type HealthState =
  | { kind: "loading" }
  | { kind: "online"; data: HealthResponse }
  | { kind: "offline"; error: string };

export function Header({
  selectedConfig,
  onConfigChange,
  hasMessages,
  onResetChat,
}: HeaderProps) {
  const [health, setHealth] = useState<HealthState>({ kind: "loading" });
  const [isRefreshing, setIsRefreshing] = useState(false);

  const checkHealth = useCallback(async (showSpinner = false) => {
    if (showSpinner) setIsRefreshing(true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const data = await fetchHealth(controller.signal);
      setHealth({ kind: "online", data });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Không thể kết nối máy chủ API";
      setHealth({ kind: "offline", error: msg });
    } finally {
      clearTimeout(timer);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void checkHealth(false);
    const interval = setInterval(() => {
      void checkHealth(false);
    }, 30000);
    return () => clearInterval(interval);
  }, [checkHealth]);

  const activeConfig =
    RAG_CONFIGS.find((c) => c.id === selectedConfig) ?? RAG_CONFIGS[0];

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-white/95 backdrop-blur-sm">
      {/* Top accent strip */}
      <div className="h-1 w-full bg-[var(--color-primary)]" />

      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Brand & Title */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--color-primary)] text-white shadow-sm">
            <Landmark className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold tracking-tight text-[var(--color-text-primary)] sm:text-lg">
              Trợ lý Hỏi đáp Thủ tục Hành chính — Lĩnh vực Hộ tịch
            </h1>
            <p className="truncate text-xs text-[var(--color-text-muted)]">
              Hệ thống Agentic RAG kiểm chứng trích dẫn văn bản quy phạm pháp
              luật
            </p>
          </div>
        </div>

        {/* Right Controls: Health Status + Config Selector + Reset */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          {/* Health Status Pill */}
          <div
            className="flex items-center gap-2 rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-3 py-1.5 text-xs"
            title={
              health.kind === "online"
                ? `API: ${health.data.status} | DB: ${health.data.database ?? "unknown"} | Mode: ${health.data.mode ?? "unknown"}`
                : health.kind === "offline"
                  ? `Lỗi kết nối: ${health.error}`
                  : "Đang kiểm tra trạng thái hệ thống..."
            }
          >
            {health.kind === "loading" && (
              <>
                <Activity className="h-3.5 w-3.5 animate-pulse text-slate-400" />
                <span className="font-medium text-slate-600">
                  Đang kiểm tra...
                </span>
              </>
            )}

            {health.kind === "online" && (
              <>
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                </span>
                <span className="font-semibold text-emerald-800">
                  Hoạt động
                </span>
                {health.data.mode && (
                  <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[11px] font-medium text-emerald-800 uppercase">
                    {health.data.mode}
                  </span>
                )}
                {health.data.database && (
                  <span
                    className={`hidden items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium sm:inline-flex ${
                      health.data.database === "connected"
                        ? "bg-blue-50 text-[var(--color-primary)]"
                        : "bg-amber-50 text-amber-800"
                    }`}
                  >
                    <Database className="h-3 w-3" />
                    {health.data.database === "connected"
                      ? "DB OK"
                      : "DB Offline"}
                  </span>
                )}
              </>
            )}

            {health.kind === "offline" && (
              <>
                <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
                <span className="font-semibold text-red-700">
                  API ngoại tuyến
                </span>
              </>
            )}

            <button
              type="button"
              onClick={() => void checkHealth(true)}
              aria-label="Kiểm tra lại kết nối máy chủ"
              className="ml-0.5 rounded-md p-0.5 text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
              />
            </button>
          </div>

          {/* Config Selector Dropdown */}
          <div className="relative flex items-center">
            <SlidersHorizontal
              className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[var(--color-primary)]"
              aria-hidden="true"
            />
            <select
              id="rag-config-select"
              aria-label="Chọn cấu hình mô hình RAG"
              value={selectedConfig}
              onChange={(e) => onConfigChange(e.target.value as RagConfigId)}
              title={activeConfig.description}
              className="h-9 appearance-none rounded-[12px] border border-[var(--color-primary-border)] bg-[var(--color-primary-soft)] py-1.5 pr-8 pl-8 text-xs font-semibold text-[var(--color-primary)] transition-colors hover:border-[var(--color-primary)] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:outline-none sm:text-[13px]"
            >
              {RAG_CONFIGS.map((cfg) => (
                <option key={cfg.id} value={cfg.id}>
                  {cfg.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 h-4 w-4 text-[var(--color-primary)]"
              aria-hidden="true"
            />
          </div>

          {/* New conversation button */}
          {hasMessages && (
            <button
              type="button"
              onClick={onResetChat}
              className="inline-flex h-9 items-center gap-1.5 rounded-[12px] border border-[var(--color-border)] bg-white px-3 text-xs font-semibold text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-primary-border)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Hỏi mới</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

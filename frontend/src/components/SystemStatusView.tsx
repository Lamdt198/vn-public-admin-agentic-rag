"use client";

import { RefreshCw } from "lucide-react";
import type { HealthState } from "@/components/Header";
import { RAG_CONFIGS, type RagConfigId } from "@/types/rag";

interface SystemStatusViewProps {
  health: HealthState;
  isRefreshingHealth: boolean;
  onRefreshHealth: () => void;
  selectedConfig: RagConfigId;
  onConfigChange: (config: RagConfigId) => void;
  onStartNewChat: () => void;
}

/**
 * Matches Figma APP 07 - Trang thai he thong:
 * Clean stacked cards for API/DB Health, RAG Config switcher, Database summary, and Hỏi mới CTA.
 */
export function SystemStatusView({
  health,
  isRefreshingHealth,
  onRefreshHealth,
  selectedConfig,
  onConfigChange,
  onStartNewChat,
}: SystemStatusViewProps) {
  const activeConfig =
    RAG_CONFIGS.find((c) => c.id === selectedConfig) ?? RAG_CONFIGS[0];

  return (
    <div className="mx-auto w-full max-w-[680px] px-4 pt-7 pb-12 sm:px-6">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-[20px] font-bold text-[var(--color-text-primary)]">
            Trạng thái hệ thống
          </h1>
          <p className="mt-0.5 text-[13px] text-[var(--color-text-muted)]">
            Cấu hình Agentic RAG (PA 1 — PostgreSQL pgvector + .NET 10)
          </p>
        </div>

        <button
          type="button"
          onClick={onRefreshHealth}
          className="inline-flex items-center gap-1.5 rounded-[12px] border border-[var(--color-border)] bg-white px-3.5 py-2 text-[12px] font-semibold text-[var(--color-text-secondary)] hover:border-[var(--color-primary-border)] hover:text-[var(--color-primary)]"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isRefreshingHealth ? "animate-spin" : ""}`}
          />
          <span>Kiểm tra lại</span>
        </button>
      </div>

      <div className="space-y-4">
        {/* Live Health Card */}
        <div
          className={`rounded-[12px] p-5 ${
            health.kind === "offline"
              ? "border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)]"
              : "bg-[var(--color-success-bg)]"
          }`}
        >
          {health.kind === "online" && (
            <>
              <div className="flex items-center gap-2 text-[14px] font-bold text-[var(--color-success-text)]">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-status-dot)]" />
                <span>Hoạt động</span>
              </div>
              <p className="mt-1 text-[12px] text-[var(--color-success-text)]">
                API: {health.data.status} • DB:{" "}
                {health.data.database ?? "connected"} • Mode:{" "}
                {health.data.mode ?? "mock"}
              </p>
            </>
          )}

          {health.kind === "loading" && (
            <>
              <div className="text-[14px] font-bold text-[var(--color-text-primary)]">
                Đang kiểm tra kết nối máy chủ…
              </div>
              <p className="mt-1 text-[12px] text-[var(--color-text-muted)]">
                Đang gọi GET /api/health
              </p>
            </>
          )}

          {health.kind === "offline" && (
            <>
              <div className="flex items-center gap-2 text-[14px] font-bold text-[var(--color-danger-text)]">
                <span className="h-2.5 w-2.5 rounded-full bg-red-600" />
                <span>API ngoại tuyến</span>
              </div>
              <p className="mt-1 text-[12px] text-[var(--color-danger-text)]">
                {health.error} — Hãy chạy `docker compose up -d --build` để bật
                dịch vụ backend.
              </p>
            </>
          )}
        </div>

        {/* RAG Config Card */}
        <div className="rounded-[12px] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <label
            htmlFor="status-rag-config"
            className="block text-[14px] font-bold text-[var(--color-text-primary)]"
          >
            Cấu hình RAG
          </label>
          <select
            id="status-rag-config"
            value={selectedConfig}
            onChange={(e) => onConfigChange(e.target.value as RagConfigId)}
            className="gov-input-focus mt-2.5 h-11 w-full rounded-[12px] border border-[var(--color-primary-border)] bg-[var(--color-primary-soft)] px-3.5 text-[13px] font-bold text-[var(--color-primary)]"
          >
            {RAG_CONFIGS.map((cfg) => (
              <option key={cfg.id} value={cfg.id}>
                {cfg.label} ({cfg.tag})
              </option>
            ))}
          </select>
          <p className="mt-2 text-[12px] leading-relaxed text-[var(--color-text-muted)]">
            {activeConfig.description}
          </p>
        </div>

        {/* Database Info Card */}
        <div className="rounded-[12px] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="text-[14px] font-bold text-[var(--color-text-primary)]">
            Cơ sở dữ liệu
          </div>
          <p className="mt-1 text-[12px] text-[var(--color-text-muted)]">
            50 thủ tục hộ tịch • Văn bản quy phạm pháp luật gốc • PostgreSQL 16
            (pgvector HNSW + Full-Text Search RRF)
          </p>
        </div>

        {/* Primary CTA */}
        <button
          type="button"
          onClick={onStartNewChat}
          className="flex h-[52px] w-full items-center justify-center rounded-[12px] bg-[var(--color-primary)] text-[14px] font-bold text-white transition-colors hover:bg-[var(--color-primary-hover)]"
        >
          Hỏi mới
        </button>
      </div>
    </div>
  );
}

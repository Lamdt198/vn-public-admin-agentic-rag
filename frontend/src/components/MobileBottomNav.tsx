"use client";

import type { AppView } from "@/types/rag";

interface MobileBottomNavProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: "home", label: "Trang chủ" },
  { id: "procedures", label: "Tra cứu" },
  { id: "chat", label: "Chat" },
  { id: "status", label: "Hệ thống" },
];

/**
 * Matches Figma FIX 3 - APP Bottom nav (sua):
 * 4 distinct touch targets (~88px each), active tab gets #EAF2FC background,
 * bold #0B4F9C label, and "● đang chọn" indicator.
 */
export function MobileBottomNav({
  activeView,
  onNavigate,
}: MobileBottomNavProps) {
  const normalizedView: AppView =
    activeView === "detail" ? "procedures" : activeView;

  return (
    <nav
      aria-label="Điều hướng di động"
      className="fixed right-0 bottom-0 left-0 z-40 border-t border-[var(--color-border)] bg-white/98 px-2 py-1.5 shadow-[0_-2px_10px_rgba(15,23,42,0.05)] backdrop-blur-sm md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
        {NAV_ITEMS.map((item) => {
          const isActive = normalizedView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-h-[56px] flex-col items-center justify-center rounded-[12px] px-1 py-1.5 text-center transition-colors ${
                isActive
                  ? "bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
                  : "text-[var(--color-text-muted)] hover:bg-slate-50"
              }`}
            >
              <span
                className={`text-[13px] leading-tight ${
                  isActive ? "font-bold" : "font-medium"
                }`}
              >
                {item.label}
              </span>
              <span className="mt-0.5 h-[14px] text-[10px] font-medium text-[var(--color-primary)]">
                {isActive ? "● đang chọn" : ""}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

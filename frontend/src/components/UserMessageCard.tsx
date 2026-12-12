"use client";

import { MessagePrimitive, useAuiState } from "@assistant-ui/react";

function formatTime(date?: Date): string {
  if (!date) return "";
  try {
    return date.toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

/**
 * Matches Figma WEB 02 & 02 - Chat hoi dap:
 * Right-aligned #0B4F9C rounded-[12px] bubble with white text and "Bạn • HH:mm" meta.
 */
export function UserMessageCard() {
  const createdAt = useAuiState((s) => s.message.createdAt);
  const timeText = formatTime(createdAt);

  return (
    <MessagePrimitive.Root className="flex w-full flex-col items-end">
      <div className="max-w-[85%] rounded-[12px] bg-[var(--color-primary)] px-4 py-3 text-[13px] leading-relaxed text-white shadow-xs sm:max-w-[72%] sm:text-[14px]">
        <MessagePrimitive.Parts />
      </div>
      <div className="mt-1 flex items-center gap-1.5 pr-1 text-[11px] text-[var(--color-text-muted)]">
        <span>Bạn</span>
        {timeText && (
          <>
            <span>•</span>
            <span>{timeText}</span>
          </>
        )}
      </div>
    </MessagePrimitive.Root>
  );
}

"use client";

import { MessagePrimitive } from "@assistant-ui/react";
import { User } from "lucide-react";

export function UserMessageCard() {
  return (
    <MessagePrimitive.Root className="mx-auto flex w-full max-w-4xl justify-end">
      <div className="flex max-w-[85%] items-start gap-2.5 sm:max-w-[75%]">
        <div className="rounded-[12px] rounded-tr-xs bg-[var(--color-primary)] px-4 py-3 text-sm leading-relaxed text-white shadow-xs sm:text-[15px]">
          <MessagePrimitive.Parts />
        </div>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-[var(--color-primary-border)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
          <User className="h-4 w-4" aria-hidden="true" />
        </div>
      </div>
    </MessagePrimitive.Root>
  );
}

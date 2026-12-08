"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AssistantRuntimeProvider,
  ComposerPrimitive,
  ThreadPrimitive,
  useExternalStoreRuntime,
  type AppendMessage,
  type ThreadMessageLike,
} from "@assistant-ui/react";
import {
  ArrowDown,
  Loader2,
  Send,
  ShieldCheck,
  Square,
} from "lucide-react";
import { AssistantMessageCard } from "@/components/AssistantMessageCard";
import { EmptyStateHome } from "@/components/EmptyStateHome";
import { Header } from "@/components/Header";
import { UserMessageCard } from "@/components/UserMessageCard";
import { sendChatQuestion } from "@/lib/api";
import {
  RAG_CONFIGS,
  type ConversationMessage,
  type RagConfigId,
} from "@/types/rag";

interface ChatActionsContextValue {
  sendQuestion: (question: string) => void;
}

const ChatActionsContext = createContext<ChatActionsContextValue>({
  sendQuestion: () => {},
});

function AssistantMessageSlot() {
  const { sendQuestion } = useContext(ChatActionsContext);
  return <AssistantMessageCard onSelectSuggestion={sendQuestion} />;
}

const THREAD_MESSAGE_COMPONENTS = {
  UserMessage: UserMessageCard,
  AssistantMessage: AssistantMessageSlot,
};

function convertMessage(message: ConversationMessage): ThreadMessageLike {
  return {
    id: message.id,
    role: message.role,
    createdAt: message.createdAt,
    content: [{ type: "text", text: message.content }],
    metadata: {
      custom: {
        response: message.response,
        config: message.config,
        error: message.error,
      },
    },
  };
}

function createMessageId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function ChatWorkspace() {
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [selectedConfig, setSelectedConfig] =
    useState<RagConfigId>("agentic-gemini");

  const configRef = useRef<RagConfigId>(selectedConfig);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    configRef.current = selectedConfig;
  }, [selectedConfig]);

  const executeQuestion = useCallback(async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (!question) return;

    const currentConfig = configRef.current;

    const userMsg: ConversationMessage = {
      id: createMessageId("user"),
      role: "user",
      content: question,
      createdAt: new Date(),
      config: currentConfig,
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsRunning(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await sendChatQuestion(
        question,
        currentConfig,
        controller.signal
      );

      const assistantMsg: ConversationMessage = {
        id: createMessageId("assistant"),
        role: "assistant",
        content: response.answer,
        createdAt: new Date(),
        config: currentConfig,
        response,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      if (controller.signal.aborted) {
        return;
      }

      const errorText =
        err instanceof Error
          ? err.message
          : "Đã xảy ra lỗi không xác định khi gọi API.";

      const assistantErrMsg: ConversationMessage = {
        id: createMessageId("assistant-err"),
        role: "assistant",
        content: `Không thể xử lý câu hỏi: ${errorText}`,
        createdAt: new Date(),
        config: currentConfig,
        error: errorText,
      };

      setMessages((prev) => [...prev, assistantErrMsg]);
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsRunning(false);
    }
  }, []);

  const handleNew = useCallback(
    async (appendMessage: AppendMessage) => {
      const textParts = appendMessage.content.filter(
        (part): part is { type: "text"; text: string } => part.type === "text"
      );
      const text = textParts
        .map((p) => p.text)
        .join("\n")
        .trim();
      if (!text) return;
      await executeQuestion(text);
    },
    [executeQuestion]
  );

  const handleCancel = useCallback(async () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsRunning(false);
  }, []);

  const handleResetChat = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsRunning(false);
    setMessages([]);
  }, []);

  const runtime = useExternalStoreRuntime<ConversationMessage>({
    isRunning,
    messages,
    convertMessage,
    onNew: handleNew,
    onCancel: handleCancel,
  });

  const actionsContextValue = useMemo(
    () => ({
      sendQuestion: (q: string) => {
        if (!isRunning) {
          void executeQuestion(q);
        }
      },
    }),
    [executeQuestion, isRunning]
  );

  const activeConfigMeta =
    RAG_CONFIGS.find((c) => c.id === selectedConfig) ?? RAG_CONFIGS[0];

  return (
    <ChatActionsContext.Provider value={actionsContextValue}>
      <AssistantRuntimeProvider runtime={runtime}>
        <div className="flex min-h-screen flex-col bg-[var(--color-surface-canvas)]">
          <Header
            selectedConfig={selectedConfig}
            onConfigChange={setSelectedConfig}
            hasMessages={messages.length > 0}
            onResetChat={handleResetChat}
          />

          <ThreadPrimitive.Root className="relative flex flex-1 flex-col">
            <ThreadPrimitive.Viewport className="flex-1 overflow-y-auto">
              <ThreadPrimitive.Empty>
                <EmptyStateHome
                  selectedConfig={selectedConfig}
                  onSubmitQuestion={actionsContextValue.sendQuestion}
                  isRunning={isRunning}
                />
              </ThreadPrimitive.Empty>

              {messages.length > 0 && (
                <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 pt-6 pb-8 sm:px-6">
                  <ThreadPrimitive.Messages
                    components={THREAD_MESSAGE_COMPONENTS}
                  />

                  {isRunning && (
                    <div className="mx-auto w-full max-w-4xl">
                      <div className="flex items-center gap-3 rounded-[12px] border border-[var(--color-primary-border)] bg-white px-4 py-3.5 text-sm text-[var(--color-text-secondary)] shadow-xs">
                        <Loader2 className="h-4 w-4 animate-spin text-[var(--color-primary)]" />
                        <span>
                          Đang tra cứu văn bản hộ tịch &amp; kiểm chứng trích
                          dẫn ({activeConfigMeta.label})...
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </ThreadPrimitive.Viewport>

            {/* Scroll to bottom floating button */}
            {messages.length > 0 && (
              <div className="pointer-events-none sticky bottom-28 z-10 flex justify-center">
                <ThreadPrimitive.ScrollToBottom className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)] shadow-md transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] disabled:hidden">
                  <ArrowDown className="h-3.5 w-3.5" />
                  <span>Cuộn xuống mới nhất</span>
                </ThreadPrimitive.ScrollToBottom>
              </div>
            )}

            {/* Bottom Composer Bar (visible in active conversation) */}
            {messages.length > 0 && (
              <div className="sticky bottom-0 z-20 border-t border-[var(--color-border)] bg-white/95 px-4 py-3 backdrop-blur-sm sm:px-6">
                <div className="mx-auto max-w-4xl">
                  <ComposerPrimitive.Root className="flex items-end gap-2 rounded-[12px] border border-[var(--color-border-strong)] bg-[var(--color-surface-muted)] p-2 transition-colors focus-within:border-[var(--color-primary)] focus-within:bg-white focus-within:ring-2 focus-within:ring-[var(--color-primary)]/15">
                    <ComposerPrimitive.Input
                      rows={1}
                      autoFocus
                      placeholder="Nhập câu hỏi tiếp theo về thủ tục hộ tịch (ví dụ: lệ phí, giấy tờ, thời hạn)..."
                      className="max-h-36 min-h-[40px] flex-1 resize-none bg-transparent px-2.5 py-2 text-sm text-[var(--color-text-primary)] placeholder:text-slate-400 focus:outline-none sm:text-[15px]"
                    />

                    {isRunning ? (
                      <ComposerPrimitive.Cancel
                        aria-label="Dừng truy vấn"
                        className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[10px] bg-red-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-red-700"
                      >
                        <Square className="h-3.5 w-3.5 fill-current" />
                        <span>Dừng</span>
                      </ComposerPrimitive.Cancel>
                    ) : (
                      <ComposerPrimitive.Send
                        aria-label="Gửi câu hỏi"
                        className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[10px] bg-[var(--color-primary)] px-4 text-xs font-semibold text-white transition-colors hover:bg-[var(--color-primary-hover)] disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
                      >
                        <Send className="h-4 w-4" />
                        <span>Gửi</span>
                      </ComposerPrimitive.Send>
                    )}
                  </ComposerPrimitive.Root>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--color-text-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                      Câu trả lời được đối chiếu với cơ sở dữ liệu thủ tục Hộ
                      tịch thí điểm.
                    </span>
                    <span className="font-medium text-[var(--color-text-secondary)]">
                      Cấu hình: {activeConfigMeta.label}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </ThreadPrimitive.Root>

          {/* Compact Footer on Empty State */}
          {messages.length === 0 && (
            <footer className="border-t border-[var(--color-border)] bg-white py-3.5 text-center text-xs text-[var(--color-text-muted)]">
              <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4">
                <span>
                  Luận văn Thạc sĩ — Agentic RAG giảm ảo giác trong hỏi đáp thủ
                  tục hành chính tiếng Việt
                </span>
                <span className="hidden text-slate-300 sm:inline">|</span>
                <span>Lĩnh vực thí điểm: 50 Thủ tục Hộ tịch</span>
              </div>
            </footer>
          )}
        </div>
      </AssistantRuntimeProvider>
    </ChatActionsContext.Provider>
  );
}

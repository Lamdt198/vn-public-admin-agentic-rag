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
import { ArrowDown, Loader2, Send, Square } from "lucide-react";
import { AssistantMessageCard } from "@/components/AssistantMessageCard";
import { EmptyStateHome } from "@/components/EmptyStateHome";
import { Header, type HealthState } from "@/components/Header";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { ProcedureDetailView } from "@/components/ProcedureDetailView";
import { ProcedureListView } from "@/components/ProcedureListView";
import { SystemStatusView } from "@/components/SystemStatusView";
import { UserMessageCard } from "@/components/UserMessageCard";
import { VerificationSidePanel } from "@/components/VerificationSidePanel";
import { fetchHealth, fetchThuTucList, sendChatQuestion } from "@/lib/api";
import {
  mergeWithApiProcedures,
  PROCEDURES_CATALOG,
  REFUSAL_SUGGESTIONS,
  type ProcedureItem,
} from "@/lib/procedures";
import type {
  AppView,
  ChatResponse,
  ConversationMessage,
  RagConfigId,
} from "@/types/rag";

interface ChatActionsContextValue {
  sendQuestion: (question: string) => void;
  inspectResponse: (response: ChatResponse, config?: RagConfigId) => void;
}

const ChatActionsContext = createContext<ChatActionsContextValue>({
  sendQuestion: () => {},
  inspectResponse: () => {},
});

function AssistantMessageSlot() {
  const { sendQuestion, inspectResponse } = useContext(ChatActionsContext);
  return (
    <AssistantMessageCard
      onSelectSuggestion={sendQuestion}
      onInspectResponse={inspectResponse}
    />
  );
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
  const [activeView, setActiveView] = useState<AppView>("home");
  const [procedures, setProcedures] =
    useState<ProcedureItem[]>(PROCEDURES_CATALOG);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProcedure, setSelectedProcedure] = useState<ProcedureItem>(
    PROCEDURES_CATALOG[0]
  );

  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [selectedConfig, setSelectedConfig] =
    useState<RagConfigId>("agentic-gemini");
  const [inspectedPanel, setInspectedPanel] = useState<{
    response: ChatResponse;
    config?: RagConfigId;
  } | null>(null);

  const [health, setHealth] = useState<HealthState>({ kind: "loading" });
  const [isRefreshingHealth, setIsRefreshingHealth] = useState(false);

  const configRef = useRef<RagConfigId>(selectedConfig);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    configRef.current = selectedConfig;
  }, [selectedConfig]);

  // Live health polling (/api/health)
  const checkHealth = useCallback(async (showSpinner = false) => {
    if (showSpinner) setIsRefreshingHealth(true);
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
      setIsRefreshingHealth(false);
    }
  }, []);

  useEffect(() => {
    void checkHealth(false);
    const interval = setInterval(() => {
      void checkHealth(false);
    }, 30000);
    return () => clearInterval(interval);
  }, [checkHealth]);

  // Enrich procedures catalog from live PostgreSQL API (/api/thu-tuc)
  useEffect(() => {
    const controller = new AbortController();
    fetchThuTucList("ho-tich", controller.signal)
      .then((apiItems) => {
        if (apiItems.length > 0) {
          setProcedures(mergeWithApiProcedures(apiItems));
        }
      })
      .catch(() => {
        // Fallback smoothly to local catalog when API is offline
      });
    return () => controller.abort();
  }, []);

  const executeQuestion = useCallback(async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (!question) return;

    setActiveView("chat");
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
      setInspectedPanel({ response, config: currentConfig });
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
    setInspectedPanel(null);
    setActiveView("chat");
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
      inspectResponse: (response: ChatResponse, config?: RagConfigId) => {
        setInspectedPanel({ response, config });
      },
    }),
    [executeQuestion, isRunning]
  );

  const latestResponse = useMemo(() => {
    if (inspectedPanel) return inspectedPanel;
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      const m = messages[i];
      if (m.role === "assistant" && m.response) {
        return { response: m.response, config: m.config };
      }
    }
    return null;
  }, [inspectedPanel, messages]);

  const handleSearchProcedures = useCallback((q: string) => {
    setSearchQuery(q);
    setActiveView("procedures");
  }, []);

  const handleOpenProcedureDetail = useCallback((proc: ProcedureItem) => {
    setSelectedProcedure(proc);
    setActiveView("detail");
  }, []);

  const handleAskAssistant = useCallback(
    (question?: string) => {
      setActiveView("chat");
      if (question && question.trim() && !isRunning) {
        void executeQuestion(question);
      }
    },
    [executeQuestion, isRunning]
  );

  return (
    <ChatActionsContext.Provider value={actionsContextValue}>
      <AssistantRuntimeProvider runtime={runtime}>
        <div className="flex min-h-screen flex-col bg-[var(--color-surface-canvas)] pb-[72px] md:pb-0">
          <Header
            activeView={activeView}
            onNavigate={setActiveView}
            selectedConfig={selectedConfig}
            onConfigChange={setSelectedConfig}
            onResetChat={handleResetChat}
            health={health}
            isRefreshingHealth={isRefreshingHealth}
            onRefreshHealth={() => void checkHealth(true)}
          />

          <main className="flex flex-1 flex-col">
            {/* View 1: WEB 01 Trang chủ */}
            {activeView === "home" && (
              <EmptyStateHome
                procedures={procedures}
                onSearchProcedures={handleSearchProcedures}
                onAskAssistant={handleAskAssistant}
                onSelectProcedure={handleOpenProcedureDetail}
              />
            )}

            {/* View 2: WEB 03 Danh sách thủ tục */}
            {activeView === "procedures" && (
              <ProcedureListView
                procedures={procedures}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onSelectProcedure={handleOpenProcedureDetail}
                onAskAssistant={handleAskAssistant}
              />
            )}

            {/* View 3: WEB 04 Chi tiết thủ tục */}
            {activeView === "detail" && (
              <ProcedureDetailView
                procedure={selectedProcedure}
                onBackToList={() => setActiveView("procedures")}
                onAskAboutProcedure={(q) => handleAskAssistant(q)}
              />
            )}

            {/* View 4: APP 07 Trạng thái hệ thống */}
            {activeView === "status" && (
              <SystemStatusView
                health={health}
                isRefreshingHealth={isRefreshingHealth}
                onRefreshHealth={() => void checkHealth(true)}
                selectedConfig={selectedConfig}
                onConfigChange={setSelectedConfig}
                onStartNewChat={handleResetChat}
              />
            )}

            {/* View 5: WEB 02 Chat 2 cột (+ FIX 2 + WEB 05 + SELF 8) */}
            {activeView === "chat" && (
              <div className="mx-auto grid w-full max-w-[1360px] flex-1 grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_390px] lg:px-8 xl:grid-cols-[minmax(0,1fr)_440px]">
                {/* Left White Chat Card */}
                <section className="flex min-h-[580px] flex-col rounded-[12px] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] lg:min-h-[680px]">
                  <ThreadPrimitive.Root className="relative flex flex-1 flex-col">
                    <ThreadPrimitive.Viewport className="flex-1 overflow-y-auto px-4 pt-5 pb-6 sm:px-6">
                      <div className="mb-5 text-center text-[12px] font-medium text-[var(--color-text-muted)]">
                        Hôm nay
                      </div>

                      <ThreadPrimitive.Empty>
                        <div className="mx-auto max-w-xl space-y-4 py-6 text-center">
                          <h2 className="text-[18px] font-bold text-[var(--color-text-primary)]">
                            Hỏi trợ lý về thủ tục Hộ tịch
                          </h2>
                          <p className="text-[13px] leading-relaxed text-[var(--color-text-muted)]">
                            Trả lời kèm trích dẫn chính thức từ
                            dichvucong.gov.vn và văn bản quy phạm pháp luật.
                            Không suy đoán khi thiếu tài liệu.
                          </p>
                          <div className="space-y-2 pt-2 text-left">
                            {REFUSAL_SUGGESTIONS.map((q) => (
                              <button
                                key={q}
                                type="button"
                                onClick={() => actionsContextValue.sendQuestion(q)}
                                className="block w-full rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface-canvas)] px-4 py-3 text-[13px] font-medium text-[var(--color-primary)] transition-colors hover:border-[var(--color-primary-border)] hover:bg-[var(--color-primary-soft)]"
                              >
                                {q}
                              </button>
                            ))}
                          </div>
                        </div>
                      </ThreadPrimitive.Empty>

                      {messages.length > 0 && (
                        <div className="flex flex-col gap-5">
                          <ThreadPrimitive.Messages
                            components={THREAD_MESSAGE_COMPONENTS}
                          />

                          {/* Loading state per Figma SELF 8 */}
                          {isRunning && (
                            <div className="flex items-center gap-3 rounded-[12px] border border-[var(--color-primary-border)] bg-[var(--color-surface-canvas)] px-4 py-3.5 text-[13px] text-[var(--color-text-secondary)]">
                              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--color-primary)]" />
                              <span>
                                Đang kiểm tra… Đang tìm tài liệu vòng 1… Trả lời
                                sẽ kèm trích dẫn, không suy đoán khi thiếu tài
                                liệu.
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </ThreadPrimitive.Viewport>

                    {/* Scroll to bottom pill */}
                    {messages.length > 0 && (
                      <div className="pointer-events-none flex justify-center pb-2">
                        <ThreadPrimitive.ScrollToBottom className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-[var(--color-border)] bg-white px-3 py-1 text-[12px] font-medium text-[var(--color-text-secondary)] shadow-sm hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] disabled:hidden">
                          <ArrowDown className="h-3.5 w-3.5" />
                          <span>Cuộn xuống</span>
                        </ThreadPrimitive.ScrollToBottom>
                      </div>
                    )}

                    {/* Rounded-24px Composer Bar (Figma WEB 02 + SELF 8 disabled style) */}
                    <div className="border-t border-slate-100 p-4 sm:px-6">
                      <ComposerPrimitive.Root className="gov-input-focus flex items-end gap-2.5 rounded-[24px] border border-[var(--color-border-input)] bg-white p-1.5 pl-4 transition-all">
                        <ComposerPrimitive.Input
                          rows={1}
                          autoFocus
                          placeholder="Nhập câu hỏi…"
                          className="max-h-32 min-h-[38px] flex-1 resize-none bg-transparent py-2 text-[14px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none"
                        />

                        {isRunning ? (
                          <ComposerPrimitive.Cancel
                            aria-label="Dừng truy vấn"
                            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[20px] bg-red-600 px-4 text-[13px] font-bold text-white transition-colors hover:bg-red-700"
                          >
                            <Square className="h-3.5 w-3.5 fill-current" />
                            <span>Dừng</span>
                          </ComposerPrimitive.Cancel>
                        ) : (
                          <ComposerPrimitive.Send
                            aria-label="Gửi câu hỏi"
                            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[20px] bg-[var(--color-primary)] px-5 text-[13px] font-bold text-white transition-colors hover:bg-[var(--color-primary-hover)] disabled:cursor-not-allowed disabled:bg-[var(--color-disabled-bg)] disabled:text-[var(--color-disabled-text)]"
                          >
                            <Send className="h-3.5 w-3.5" />
                            <span>Gửi</span>
                          </ComposerPrimitive.Send>
                        )}
                      </ComposerPrimitive.Root>
                    </div>
                  </ThreadPrimitive.Root>
                </section>

                {/* Right White Verification Panel */}
                <VerificationSidePanel
                  response={latestResponse?.response}
                  configId={latestResponse?.config ?? selectedConfig}
                  isRunning={isRunning}
                />
              </div>
            )}
          </main>

          {/* Soft Blue Footer Bar (Figma WEB 01/02/03/04: #EAF2FB, 40px) */}
          <footer className="hidden min-h-[40px] items-center justify-center bg-[var(--color-primary-footer)] px-4 py-2 text-center text-[12px] text-[var(--color-primary)] md:flex">
            Trợ lý Dịch vụ công — Lĩnh vực Hộ tịch • UBND cấp xã • Nguồn:
            dichvucong.gov.vn • Trả lời từ tài liệu chính thức
          </footer>

          {/* Mobile Bottom Nav (Figma FIX 3: 4 items, 88px touch area, active pill) */}
          <MobileBottomNav
            activeView={activeView}
            onNavigate={setActiveView}
          />
        </div>
      </AssistantRuntimeProvider>
    </ChatActionsContext.Provider>
  );
}

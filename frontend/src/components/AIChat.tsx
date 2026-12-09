import { useState, useEffect, useRef } from "react";
import { Icon } from "@iconify/react";
import api from "../api/api";

interface AIChatProps {
  activeQuestionText?: string;
  answerDraft?: {
    question: string;
    transcript: string;
    metrics: {
      wordCount: number;
      elapsedSeconds: number;
      wordsPerMinute: number;
      pace: "slow" | "optimal" | "rushed";
      totalFillers: number;
      fillerCounts: Record<string, number>;
    };
  } | null;
}

interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export default function AIChat({ activeQuestionText, answerDraft }: AIChatProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "Welcome to your Interview Coaching Session. Select any generated question from your syllabus, or type your practice response below to receive structured STAR critique and technical evaluation.",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-populate when verbal voice interview transcript arrives
  useEffect(() => {
    if (!answerDraft) return;
    const paceLabel =
      answerDraft.metrics.pace === "optimal"
        ? "Optimal & Confident"
        : answerDraft.metrics.pace === "slow"
        ? "Slow / Deliberate"
        : "Fast / Rushed";
    const fillerSummary =
      Object.entries(answerDraft.metrics.fillerCounts)
        .filter(([, count]) => count > 0)
        .map(([word, count]) => `${word}: ${count}`)
        .join(", ") || "none detected";

    setInput(
      `Please provide comprehensive feedback on my verbal interview response.\n\nQuestion: "${answerDraft.question}"\n\nTranscript: "${answerDraft.transcript}"\n\nDelivery Telemetry: ${answerDraft.metrics.wordCount} words in ${answerDraft.metrics.elapsedSeconds}s (${answerDraft.metrics.wordsPerMinute} WPM, ${paceLabel}); ${answerDraft.metrics.totalFillers} fillers (${fillerSummary}).`
    );
  }, [answerDraft]);

  // Scroll to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const buildCoachFallback = (promptText: string, questionContext?: string) => {
    const trimmed = promptText.trim();
    const lower = trimmed.toLowerCase();

    if (/^(hi+|hello+|hey+|good\s+(morning|afternoon|evening)|greetings)[\s!.,?]*$/i.test(trimmed)) {
      return questionContext
        ? `Hi! I'm your Interview Coach. Ready to practice the active question:\n\n"${questionContext}"\n\nWrite your draft answer below for instant feedback, or use **Score my answer depth** / **Model STAR Answer**.`
        : "Hi! I'm your Interview Coach. Select any question from your syllabus and paste your draft answer below, or ask about a concept or STAR structure.";
    }

    if (lower.includes("star") || lower.includes("model answer")) {
      const qFocus = questionContext ? ` for:\n**"${questionContext}"**\n\n` : ":\n\n";
      return (
        `**90-Second STAR Answer Guide**${qFocus}` +
        `- **Situation (15s):** Name the project, scale, and constraint you faced.\n` +
        `- **Task (15s):** Clarify what *you* were accountable for fixing or delivering.\n` +
        `- **Action (45s):** Detail the exact technical/strategic steps and key trade-offs you evaluated.\n` +
        `- **Result (15s):** Close with measurable impact (e.g., latency %, reliability, or team velocity).`
      );
    }

    if (lower.includes("score") || trimmed.split(/\s+/).length >= 18) {
      const words = trimmed.split(/\s+/).filter(Boolean);
      const qTerms = (questionContext || trimmed)
        .toLowerCase()
        .match(/[a-z0-9_+#.-]{3,}/g) || [];
      const matched = Array.from(new Set(qTerms)).filter((t) => lower.includes(t)).slice(0, 4);
      return (
        `**Interview Coaching Review**\n` +
        `- **Answer Length:** ${words.length} words${words.length >= 35 ? " (well-balanced for a 45–60s spoken answer)" : " (consider expanding with a real project example)"}.\n` +
        (matched.length > 0
          ? `- **Relevant Concepts Covered:** ${matched.join(", ")}.\n`
          : "") +
        `- **Next Upgrade:** Add one concrete trade-off (why this choice vs. alternatives) and a quantified production outcome.`
      );
    }

    return questionContext
      ? `Here's how to approach **"${questionContext}"**:\n\nStart with a crisp 1-sentence core definition, explain one architectural/practical trade-off, and back it up with a real example from your resume.`
      : "Break your response into: (1) crisp core definition, (2) practical mechanism + trade-off, and (3) a real project example with measurable results.";
  };

  const sendMessage = async (overrideMessage?: string, displayLabel?: string) => {
    const textToSend = overrideMessage || input;
    if (!textToSend.trim() || loading) return;

    const userMsg: Message = {
      role: "user",
      content: displayLabel || textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!overrideMessage) {
      setInput("");
    }
    setLoading(true);

    try {
      const res = await api.post("/ai/chat", {
        message: textToSend,
      });

      const rawReply: string = res.data?.reply || "";
      const isGenericOffline =
        !rawReply.trim() ||
        /operating in offline mode|currently in offline mode|rate-limited/i.test(rawReply);

      const assistantMsg: Message = {
        role: "assistant",
        content: isGenericOffline
          ? buildCoachFallback(textToSend, activeQuestionText)
          : rawReply,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      console.log("CHAT ERROR:", err);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: buildCoachFallback(textToSend, activeQuestionText),
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 1500);
  };

  const renderContent = (content: string) => {
    const parts = content.split(/(```[\s\S]*?```)/g);
    return parts.map((part, index) => {
      if (part.startsWith("```") && part.endsWith("```")) {
        const codeLines = part.slice(3, -3).trim().split("\n");
        const firstLine = codeLines[0].trim();
        const isLang = firstLine && !firstLine.includes(" ");
        const language = isLang ? firstLine : "code";
        const code = isLang ? codeLines.slice(1).join("\n") : codeLines.join("\n");

        return (
          <div key={index} className="my-2.5 sm:my-3 rounded border border-border bg-surface-subtle overflow-hidden max-w-full">
            <div className="flex justify-between items-center gap-2 px-3 py-1.5 bg-surface border-b border-border text-[10px] font-mono text-ink-secondary">
              <span className="uppercase truncate">{language}</span>
              <button
                type="button"
                onClick={() => navigator.clipboard.writeText(code)}
                className="hover:text-primary transition-colors shrink-0"
              >
                Copy snippet
              </button>
            </div>
            <pre className="p-2.5 sm:p-3 font-mono text-[11px] sm:text-xs text-ink-primary overflow-x-auto leading-relaxed">
              <code>{code}</code>
            </pre>
          </div>
        );
      }

      // Format bold text
      return (
        <span key={index} className="whitespace-pre-wrap break-words">
          {part.split(/(\*\*.*?\*\*)/g).map((chunk, cIdx) => {
            if (chunk.startsWith("**") && chunk.endsWith("**")) {
              return (
                <strong key={cIdx} className="font-semibold text-ink-primary">
                  {chunk.slice(2, -2)}
                </strong>
              );
            }
            return chunk;
          })}
        </span>
      );
    });
  };

  return (
    <div className="flex flex-col h-full w-full min-w-0 bg-surface border border-border rounded-lg overflow-hidden shadow-subtle">
      {/* Header */}
      <div className="px-3.5 sm:px-5 py-3 sm:py-3.5 border-b border-border bg-surface-subtle flex items-center justify-between gap-2 text-xs shrink-0">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <div className="w-6 h-6 rounded bg-primary-light text-primary flex items-center justify-center shrink-0">
            <Icon icon="solar:code-2-bold-duotone" className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0 truncate">
            <span className="font-sans font-bold text-ink-primary">AI Interview Coach</span>
            <span className="hidden sm:inline font-sans text-[11px] text-ink-muted ml-2">
              STAR Evaluation
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="w-2 h-2 rounded-full bg-primary inline-block" />
          <span className="font-sans text-[11px] text-primary font-semibold">Active</span>
        </div>
      </div>

      {/* Messages Stream */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-5 space-y-3 sm:space-y-4 scrollbar-editorial bg-canvas/30">
        {messages.map((msg, i) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={i}
              className={`flex flex-col min-w-0 ${isUser ? "items-end" : "items-start"}`}
            >
              <div className="flex items-center gap-2 mb-1 text-[11px] font-sans text-ink-muted px-1">
                <span>{isUser ? "Candidate Response" : "Interview Coach"}</span>
                <span>&bull;</span>
                <span className="tabular-nums">{msg.timestamp}</span>
              </div>

              <div
                className={`max-w-[92%] sm:max-w-[85%] min-w-0 overflow-hidden break-words rounded-lg p-3 sm:p-4 text-xs sm:text-sm leading-relaxed ${
                  isUser
                    ? "bg-primary text-white shadow-subtle"
                    : "bg-surface border border-border text-ink-primary shadow-subtle"
                }`}
              >
                {renderContent(msg.content)}

                {!isUser && (
                  <div className="mt-3 pt-2.5 border-t border-border-subtle flex flex-wrap justify-between items-center gap-2 text-[11px] text-ink-muted">
                    <span className="font-sans font-medium">STAR Model Feedback</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(msg.content, i)}
                      className="hover:text-primary transition-colors flex items-center gap-1 shrink-0"
                    >
                      {copiedIndex === i ? (
                        <>
                          <Icon icon="solar:check-circle-bold-duotone" className="w-3 h-3 text-primary" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Icon icon="solar:copy-bold-duotone" className="w-3 h-3" />
                          <span>Copy Answer</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex flex-col items-start min-w-0">
            <div className="flex items-center gap-2 mb-1 text-[11px] font-sans text-ink-muted px-1">
              <span>Interview Coach</span>
              <span>&bull;</span>
              <span>Analyzing</span>
            </div>
            <div className="p-3 sm:p-4 rounded-lg bg-surface border border-border text-xs text-ink-secondary flex items-center gap-2 shadow-subtle max-w-[92%] sm:max-w-[85%]">
              <span className="w-2 h-2 rounded-full bg-primary animate-ping shrink-0" />
              <span className="font-sans text-xs">Evaluating answer structure &amp; metrics...</span>
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Quick Prompts Ribbon */}
      <div className="px-3 sm:px-4 py-2 border-t border-border bg-surface-subtle flex items-center gap-2 overflow-x-auto hide-scrollbar shrink-0">
        <span className="font-sans text-[11px] font-medium text-ink-muted shrink-0">
          Suggestions:
        </span>
        <button
          type="button"
          onClick={() => {
            const label = "How would an interviewer score this answer on architectural depth and production considerations?";
            const payload = activeQuestionText
              ? `${label}\n\nActive Question: "${activeQuestionText}"`
              : label;
            void sendMessage(payload, label);
          }}
          className="text-[11px] font-sans px-2.5 py-1 rounded bg-surface border border-border text-ink-secondary hover:text-ink-primary hover:border-primary shrink-0 whitespace-nowrap transition-colors"
        >
          Score my answer depth
        </button>
        <button
          type="button"
          onClick={() => {
            const label = "Provide a concise 90-second model answer using the STAR (Situation, Task, Action, Result) methodology.";
            const payload = activeQuestionText
              ? `${label}\n\nQuestion: "${activeQuestionText}"`
              : label;
            void sendMessage(payload, label);
          }}
          className="text-[11px] font-sans px-2.5 py-1 rounded bg-surface border border-border text-ink-secondary hover:text-ink-primary hover:border-primary shrink-0 whitespace-nowrap transition-colors"
        >
          Model STAR Answer
        </button>
      </div>

      {/* Input Area */}
      <div className="p-3 sm:p-4 border-t border-border bg-surface shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="flex items-end gap-2"
        >
          <textarea
            ref={textareaRef}
            rows={2}
            className="input-field !min-h-[44px] max-h-32 flex-1 min-w-0 text-xs sm:text-sm py-2.5 px-3 resize-none leading-relaxed scrollbar-editorial"
            placeholder="Ask a question or draft your answer for review..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            disabled={loading}
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            aria-label="Send message"
            className="btn-primary !min-h-[44px] !px-3 sm:!px-4 shrink-0"
          >
            <span className="hidden sm:inline">Send</span>
            <Icon icon="solar:plain-2-bold-duotone" className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}

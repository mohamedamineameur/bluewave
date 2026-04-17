"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

import { CHAT_REQUEST_MAX_MESSAGES } from "@/lib/chatLimits";
import type { AppLocale } from "@/i18n/routing";
import { Button } from "@/ui/components/Button";
import { cn } from "@/ui/cn";

type DialogMessage = { role: "user" | "assistant"; content: string };

function copy(locale: AppLocale, fr: string, en: string) {
  return locale === "fr" ? fr : en;
}

function AgentAvatar({
  size,
  className,
  avatarSrc,
}: {
  size: number;
  className?: string;
  avatarSrc: string;
}) {
  return (
    <Image
      src={avatarSrc}
      alt=""
      width={size}
      height={size}
      className={cn("rounded-full object-cover shadow-md ring-2 ring-background/90", className)}
      sizes={`${size}px`}
    />
  );
}

function ChatTypingIndicator({
  locale,
  agentName,
  avatarSrc,
}: {
  locale: AppLocale;
  agentName: string;
  avatarSrc: string;
}) {
  return (
    <div className="flex max-w-[min(100%,20rem)] items-end gap-2">
      <AgentAvatar size={32} className="shrink-0 opacity-95" avatarSrc={avatarSrc} />
      <div
        className="flex items-center gap-1 rounded-2xl rounded-bl-md bg-surface px-4 py-3 shadow-sm ring-1 ring-primary/[0.08] dark:bg-foreground/[0.12] dark:ring-white/10"
        role="status"
        aria-live="polite"
        aria-label={copy(locale, `${agentName} rédige une réponse`, `${agentName} is typing`)}
      >
        <span className="chat-typing-dot size-2 rounded-full bg-primary/65 dark:bg-primary-foreground/50" />
        <span className="chat-typing-dot size-2 rounded-full bg-primary/65 dark:bg-primary-foreground/50" />
        <span className="chat-typing-dot size-2 rounded-full bg-primary/65 dark:bg-primary-foreground/50" />
      </div>
    </div>
  );
}

export function ChatWidget({
  locale,
  agentName,
  avatarSrc,
}: {
  locale: AppLocale;
  agentName: string;
  avatarSrc: string;
}) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<DialogMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    setBusy(true);
    setError(null);
    const nextMessages: DialogMessage[] = [...messages, { role: "user", content: text }];
    setMessages(nextMessages);
    setInput("");
    const messagesForApi = nextMessages.slice(-CHAT_REQUEST_MAX_MESSAGES);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: messagesForApi, locale }),
      });
      const json = (await response.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
        retryAfterSec?: number;
      };
      if (!response.ok) {
        if (response.status === 429) {
          setError(
            copy(
              locale,
              `Trop de messages. Réessaie dans ${json.retryAfterSec ?? 60} s.`,
              `Too many messages. Try again in ${json.retryAfterSec ?? 60} s.`,
            ),
          );
          setMessages(messages);
          return;
        }
        if (response.status === 503) {
          setError(
            copy(locale, "Le chat n'est pas disponible pour le moment.", "Chat is not available right now."),
          );
          setMessages(messages);
          return;
        }
        setError(copy(locale, "Impossible d'obtenir une réponse.", "Could not get a response."));
        setMessages(messages);
        return;
      }
      const reply = typeof json.reply === "string" ? json.reply : "";
      setMessages([...nextMessages, { role: "assistant", content: reply }]);
    } catch {
      setError(copy(locale, "Erreur réseau.", "Network error."));
      setMessages(messages);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-label={copy(locale, `Ouvrir le chat avec ${agentName}, BlueWave`, `Open chat with ${agentName}, BlueWave`)}
        onClick={() => setOpen(true)}
        className={cn(
          "fixed bottom-28 right-4 z-[35] md:bottom-8 md:right-8",
          "group flex size-[4.25rem] items-center justify-center rounded-full",
          "shadow-[0_12px_40px_-8px_rgba(10,42,102,0.55)] ring-[3px] ring-background transition-transform duration-200 hover:scale-[1.04] active:scale-[0.98]",
        )}
      >
        <span
          className="absolute inset-0 rounded-full ring-1 ring-foreground/10"
          style={{
            backgroundImage: "linear-gradient(135deg, var(--primary), var(--accent))",
          }}
        />
        <span className="relative size-[3.35rem] overflow-hidden rounded-full ring-2 ring-white/35">
          <Image
            src={avatarSrc}
            alt=""
            width={54}
            height={54}
            className="size-full object-cover"
            sizes="54px"
          />
        </span>
        <span
          className="absolute -bottom-0.5 -right-0.5 grid size-6 place-items-center rounded-full bg-emerald-500 text-[10px] font-bold text-white shadow-md ring-2 ring-background"
          aria-hidden="true"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="opacity-95">
            <path
              d="M8 10h8M8 14h5M5 5h14a2 2 0 012 2v8a2 2 0 01-2 2h-4l-4 3v-3H5a2 2 0 01-2-2V7a2 2 0 012-2z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-[45] flex items-end justify-end bg-black/40 p-3 backdrop-blur-[2px] md:items-center md:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={copy(locale, `Discussion avec ${agentName}, BlueWave`, `Chat with ${agentName}, BlueWave`)}
        >
          <button
            type="button"
            aria-label={copy(locale, "Fermer", "Close")}
            className="absolute inset-0 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div
            className={cn(
              "relative flex max-h-[min(92dvh,680px)] w-[min(94vw,420px)] min-h-0 flex-col overflow-hidden rounded-[1.35rem]",
              "bg-background shadow-[0_24px_80px_-20px_rgba(10,42,102,0.35)] ring-1 ring-primary/10 dark:ring-white/10",
            )}
          >
            <header
              className={cn(
                "relative shrink-0 overflow-hidden border-b border-foreground/10 px-5 pb-5 pt-5 text-primary-foreground",
                "shadow-[inset_0_-1px_0_rgba(255,255,255,0.06)]",
              )}
              style={{
                backgroundImage: "linear-gradient(135deg, var(--primary), var(--accent))",
              }}
            >
              <div className="pointer-events-none absolute -right-6 -top-10 size-40 rounded-full bg-background/15 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-8 left-0 size-32 rounded-full bg-background/10 blur-2xl" />
              <div className="relative flex items-center justify-between gap-4">
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <div className="relative shrink-0">
                    <AgentAvatar size={60} className="ring-[3px] ring-background/40 shadow-lg" avatarSrc={avatarSrc} />
                    <span
                      className="absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full border-[3px] border-primary/40 bg-emerald-400 shadow-md"
                      title={copy(locale, "En ligne", "Online")}
                    />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <p className="text-[0.7rem] font-bold uppercase tracking-[0.16em] text-primary-foreground/90 drop-shadow-sm">
                      {copy(locale, "BlueWave", "BlueWave")}
                    </p>
                    <h2 className="truncate text-xl font-bold leading-tight tracking-tight text-primary-foreground drop-shadow-[0_1px_2px_rgba(0,0,0,0.25)]">
                      {agentName}
                    </h2>
                    <p className="line-clamp-2 text-[0.8125rem] font-medium leading-snug text-primary-foreground/90">
                      {copy(locale, "Conseillère service client · Gatineau–Ottawa", "Customer advisor · Gatineau–Ottawa")}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className={cn(
                    "shrink-0 rounded-xl border border-primary-foreground/25 bg-background/10 px-3.5 py-2.5 text-sm font-semibold text-primary-foreground",
                    "shadow-sm backdrop-blur-sm transition-colors hover:bg-background/15 active:bg-background/12",
                    "min-h-11 min-w-[4.5rem]",
                  )}
                  onClick={() => setOpen(false)}
                >
                  {copy(locale, "Fermer", "Close")}
                </button>
              </div>
            </header>

            <div
              ref={scrollRef}
              className="min-h-0 flex-1 space-y-3.5 overflow-y-auto bg-gradient-to-b from-background via-background to-surface/40 px-3 py-4 dark:via-background dark:to-foreground/[0.02]"
            >
              {messages.length === 0 ? (
                <div className="mx-auto flex max-w-[18rem] flex-col items-center rounded-2xl bg-surface/80 px-5 py-6 text-center shadow-sm ring-1 ring-primary/[0.06] dark:bg-foreground/[0.06] dark:ring-white/10">
                  <AgentAvatar size={72} className="mb-3 ring-4 ring-white/80 dark:ring-white/10" avatarSrc={avatarSrc} />
                  <p className="text-sm font-semibold text-foreground">
                    {copy(locale, `Bonjour, je suis ${agentName}.`, `Hi, I'm ${agentName}.`)}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-muted dark:text-foreground/65">
                    {copy(
                      locale,
                      "Posez-moi vos questions sur nos services, les tarifs affichés ou une réservation.",
                      "Ask me about our services, listed prices, or booking a visit.",
                    )}
                  </p>
                </div>
              ) : null}
              {messages.map((m, i) =>
                m.role === "user" ? (
                  <div key={i} className="flex justify-end">
                    <div
                      className={cn(
                        "max-w-[min(100%,18.5rem)] rounded-2xl rounded-br-md px-3.5 py-2.5 text-sm leading-relaxed",
                        "text-primary-foreground shadow-md shadow-primary/25",
                      )}
                      style={{
                        backgroundImage: "linear-gradient(135deg, var(--primary), var(--accent))",
                      }}
                    >
                      <p className="whitespace-pre-wrap break-words">{m.content}</p>
                    </div>
                  </div>
                ) : (
                  <div key={i} className="flex max-w-[min(100%,20.5rem)] items-end gap-2">
                    <AgentAvatar size={32} className="shrink-0" avatarSrc={avatarSrc} />
                    <div
                      className={cn(
                        "flex-1 rounded-2xl rounded-bl-md px-3.5 py-2.5 text-sm leading-relaxed",
                        "bg-surface text-foreground shadow-sm ring-1 ring-primary/[0.08] dark:ring-white/10",
                      )}
                    >
                      <p className="whitespace-pre-wrap break-words">{m.content}</p>
                    </div>
                  </div>
                ),
              )}
              {busy ? <ChatTypingIndicator locale={locale} agentName={agentName} avatarSrc={avatarSrc} /> : null}
            </div>

            {error ? (
              <p
                className="shrink-0 border-t border-red-500/15 bg-red-500/[0.06] px-4 py-2 text-xs text-red-700 dark:text-red-300"
                role="alert"
              >
                {error}
              </p>
            ) : null}

            <div className="shrink-0 border-t border-primary/[0.08] bg-background/95 p-3 dark:border-white/10">
              <div className="flex gap-2 rounded-2xl border border-primary/12 bg-surface/50 p-1.5 shadow-inner dark:border-white/10 dark:bg-foreground/[0.04] focus-within:border-primary/25 focus-within:ring-2 focus-within:ring-primary/20">
                <label className="sr-only" htmlFor="chat-widget-input">
                  {copy(locale, `Message à ${agentName}`, `Message to ${agentName}`)}
                </label>
                <textarea
                  id="chat-widget-input"
                  rows={2}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void send();
                    }
                  }}
                  className="min-h-[2.75rem] flex-1 resize-none rounded-xl bg-transparent px-2.5 py-2 text-sm outline-none placeholder:text-foreground/40"
                  placeholder={copy(locale, "Écrivez votre message…", "Type your message…")}
                  disabled={busy}
                />
                <Button
                  type="button"
                  className="shrink-0 self-end rounded-xl px-4 shadow-sm"
                  disabled={busy || !input.trim()}
                  onClick={() => void send()}
                >
                  {copy(locale, "Envoyer", "Send")}
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

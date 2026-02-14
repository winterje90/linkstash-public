"use client";

import { ChatMessage as ChatMessageType } from "@/lib/types";

interface ChatMessageProps {
  message: ChatMessageType;
}

export default function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"} animate-fade-in`}>
      <div
        className={`max-w-[80%] rounded-2xl px-4 py-3 ${
          isUser
            ? "bg-accent text-background rounded-br-md"
            : "bg-surface border border-border rounded-bl-md"
        }`}
      >
        <p className="text-sm leading-relaxed whitespace-pre-wrap">
          {message.content}
        </p>

        {/* Referenced posts */}
        {message.references && message.references.length > 0 && (
          <div className="mt-3 pt-3 border-t border-border/50 space-y-1.5">
            <p
              className="text-xs text-muted-dim uppercase tracking-wider"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              Referenced Posts
            </p>
            {message.references.map((ref) => (
              <a
                key={ref.id}
                href={ref.linkedin_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-2 p-2 rounded-lg bg-surface-hover/50 hover:bg-surface-hover transition-colors group"
              >
                <svg
                  className="mt-0.5 shrink-0 text-muted-dim group-hover:text-accent transition-colors"
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                  <polyline points="15 3 21 3 21 9" />
                  <line x1="10" y1="14" x2="21" y2="3" />
                </svg>
                <div className="min-w-0">
                  <p
                    className="text-xs font-medium text-accent"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    {ref.author_name}
                  </p>
                  <p className="text-xs text-muted truncate">{ref.summary}</p>
                </div>
              </a>
            ))}
          </div>
        )}

        {/* Referenced contacts */}
        {message.contactReferences && message.contactReferences.length > 0 && (
          <div className="mt-3 pt-3 border-t border-border/50 space-y-1.5">
            <p
              className="text-xs text-muted-dim uppercase tracking-wider"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              Referenced Contacts
            </p>
            {message.contactReferences.map((ref) => (
              <a
                key={ref.id}
                href={ref.linkedin_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-2 p-2 rounded-lg bg-surface-hover/50 hover:bg-surface-hover transition-colors group"
              >
                <svg
                  className="mt-0.5 shrink-0 text-muted-dim group-hover:text-accent transition-colors"
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
                <div className="min-w-0">
                  <p
                    className="text-xs font-medium text-accent"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    {ref.name}
                  </p>
                  <p className="text-xs text-muted truncate">{ref.headline}</p>
                </div>
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

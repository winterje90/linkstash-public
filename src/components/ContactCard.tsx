"use client";

import { Contact } from "@/lib/types";

interface ContactCardProps {
  contact: Contact;
  onSelect: (contact: Contact) => void;
  onToggleStar: (contact: Contact) => void;
}

export default function ContactCard({ contact, onSelect, onToggleStar }: ContactCardProps) {
  const initials = contact.name
    ? contact.name
        .split(" ")
        .map((w) => w[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "?";

  return (
    <article
      onClick={() => onSelect(contact)}
      className="group relative bg-surface border border-border rounded-xl p-5 cursor-pointer
        hover:border-border-hover hover:bg-surface-hover transition-all duration-300
        opacity-0 animate-fade-in"
    >
      {/* Star button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onToggleStar(contact);
        }}
        className="absolute top-4 right-4 p-1 text-muted-dim hover:text-star transition-colors"
        aria-label={contact.is_starred ? "Unstar contact" : "Star contact"}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill={contact.is_starred ? "var(--star)" : "none"}
          stroke={contact.is_starred ? "var(--star)" : "currentColor"}
          strokeWidth="1.5"
        >
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      </button>

      {/* Profile photo + Name */}
      <div className="flex items-center gap-3 mb-3">
        {contact.profile_photo_url ? (
          <img
            src={contact.profile_photo_url}
            alt=""
            className="w-10 h-10 rounded-full object-cover border border-border"
          />
        ) : (
          <div className="w-10 h-10 rounded-full bg-accent-glow border border-accent/20 flex items-center justify-center text-sm font-semibold text-accent">
            {initials}
          </div>
        )}
        <div className="min-w-0 flex-1 pr-6">
          <p className="text-foreground text-sm font-medium truncate">
            {contact.name}
          </p>
          {(contact.company || contact.role) && (
            <p className="text-xs text-muted truncate" style={{ fontFamily: "var(--font-mono)" }}>
              {contact.role}{contact.role && contact.company ? " at " : ""}{contact.company}
            </p>
          )}
        </div>
      </div>

      {/* Headline */}
      <p className="text-foreground/80 text-sm leading-relaxed mb-3 line-clamp-2">
        {contact.headline}
      </p>

      {/* Tags */}
      {contact.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {contact.tags.slice(0, 4).map((tag) => (
            <span
              key={tag}
              className="px-2 py-0.5 text-xs rounded-full bg-accent-glow text-accent-dim border border-accent/10"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {tag}
            </span>
          ))}
          {contact.tags.length > 4 && (
            <span className="text-xs text-muted-dim">+{contact.tags.length - 4}</span>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-dim">
          {contact.category && (
            <span className="text-muted">{contact.category}</span>
          )}
        </span>
        <time
          className="text-xs text-muted-dim"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {new Date(contact.created_at).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          })}
        </time>
      </div>

      {/* Hover glow effect */}
      <div className="absolute inset-0 rounded-xl bg-accent/[0.02] opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
    </article>
  );
}

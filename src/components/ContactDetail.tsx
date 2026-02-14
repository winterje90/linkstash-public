"use client";

import { useState } from "react";
import { Contact } from "@/lib/types";

interface ContactDetailProps {
  contact: Contact;
  onClose: () => void;
  onUpdate: (contact: Contact) => void;
  onDelete: (id: string) => void;
}

export default function ContactDetail({ contact, onClose, onUpdate, onDelete }: ContactDetailProps) {
  const [notes, setNotes] = useState(contact.notes);
  const [category, setCategory] = useState(contact.category);
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState(contact.tags);
  const [saving, setSaving] = useState(false);

  const initials = contact.name
    ? contact.name
        .split(" ")
        .map((w) => w[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "?";

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/contacts/${contact.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes, category, tags }),
      });
      if (res.ok) {
        const updated = await res.json();
        onUpdate(updated);
      }
    } catch (err) {
      console.error("Failed to save:", err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Delete this contact permanently?")) return;
    try {
      const res = await fetch(`/api/contacts/${contact.id}`, { method: "DELETE" });
      if (res.ok) onDelete(contact.id);
    } catch (err) {
      console.error("Failed to delete:", err);
    }
  };

  const addTag = () => {
    const trimmed = tagInput.trim().toLowerCase();
    if (trimmed && !tags.includes(trimmed)) {
      setTags([...tags, trimmed]);
      setTagInput("");
    }
  };

  const removeTag = (tag: string) => {
    setTags(tags.filter((t) => t !== tag));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="relative w-full max-w-xl h-full bg-surface border-l border-border overflow-y-auto animate-fade-in">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-surface/95 backdrop-blur-sm border-b border-border px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-muted hover:text-foreground hover:bg-surface-hover transition-colors"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
            <h2 className="text-lg font-semibold text-foreground" style={{ fontFamily: "var(--font-display)" }}>
              Contact Detail
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDelete}
              className="px-3 py-1.5 text-xs rounded-lg text-danger hover:bg-danger/10 transition-colors"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              Delete
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-1.5 text-xs rounded-lg bg-accent text-background font-medium hover:bg-accent-dim transition-colors disabled:opacity-50"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </div>

        <div className="px-6 py-5 space-y-6">
          {/* Profile header */}
          <div className="flex items-center gap-4">
            {contact.profile_photo_url ? (
              <img
                src={contact.profile_photo_url}
                alt=""
                className="w-16 h-16 rounded-full object-cover border border-border"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-accent-glow border border-accent/20 flex items-center justify-center text-xl font-semibold text-accent">
                {initials}
              </div>
            )}
            <div>
              <h3 className="text-xl font-semibold text-foreground" style={{ fontFamily: "var(--font-display)" }}>
                {contact.name}
              </h3>
              <p className="text-sm text-muted mt-0.5">{contact.headline}</p>
              {contact.location && (
                <p className="text-xs text-muted-dim mt-1 flex items-center gap-1" style={{ fontFamily: "var(--font-mono)" }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  {contact.location}
                </p>
              )}
            </div>
          </div>

          {/* About */}
          {contact.about && (
            <div>
              <label className="text-xs uppercase tracking-wider text-muted-dim mb-2 block" style={{ fontFamily: "var(--font-mono)" }}>
                About
              </label>
              <p className="text-foreground/80 text-sm leading-relaxed whitespace-pre-wrap">
                {contact.about}
              </p>
            </div>
          )}

          {/* Work History */}
          {contact.work_history && contact.work_history.length > 0 && (
            <div>
              <label className="text-xs uppercase tracking-wider text-muted-dim mb-3 block" style={{ fontFamily: "var(--font-mono)" }}>
                Experience
              </label>
              <div className="space-y-3">
                {contact.work_history.map((wh) => (
                  <div
                    key={wh.id}
                    className="relative pl-5 before:absolute before:left-0 before:top-2 before:w-2 before:h-2 before:rounded-full before:bg-accent/40 after:absolute after:left-[3px] after:top-4 after:w-px after:h-[calc(100%-4px)] after:bg-border last:after:hidden"
                  >
                    <p className="text-sm font-medium text-foreground">
                      {wh.role_title}
                    </p>
                    <p className="text-xs text-muted" style={{ fontFamily: "var(--font-mono)" }}>
                      {wh.company_name}
                      {wh.company_type && (
                        <span className="text-muted-dim"> · {wh.company_type}</span>
                      )}
                    </p>
                    {wh.date_range && (
                      <p className="text-xs text-muted-dim mt-0.5" style={{ fontFamily: "var(--font-mono)" }}>
                        {wh.date_range}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Category */}
          <div>
            <label className="text-xs uppercase tracking-wider text-muted-dim mb-2 block" style={{ fontFamily: "var(--font-mono)" }}>
              Category
            </label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g. Engineering, Product, Founder..."
              className="w-full bg-surface-hover border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-dim focus:outline-none focus:border-accent/50 transition-colors"
            />
          </div>

          {/* Tags */}
          <div>
            <label className="text-xs uppercase tracking-wider text-muted-dim mb-2 block" style={{ fontFamily: "var(--font-mono)" }}>
              Tags
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded-full bg-accent-glow text-accent-dim border border-accent/10"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {tag}
                  <button
                    onClick={() => removeTag(tag)}
                    className="hover:text-accent transition-colors"
                  >
                    &times;
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
                placeholder="Add tag..."
                className="flex-1 bg-surface-hover border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-dim focus:outline-none focus:border-accent/50 transition-colors"
              />
              <button
                onClick={addTag}
                className="px-3 py-2 text-xs rounded-lg border border-border text-muted hover:text-foreground hover:border-border-hover transition-colors"
              >
                Add
              </button>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="text-xs uppercase tracking-wider text-muted-dim mb-2 block" style={{ fontFamily: "var(--font-mono)" }}>
              Notes
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              placeholder="Why is this person interesting? What did you discuss?"
              className="w-full bg-surface-hover border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-dim focus:outline-none focus:border-accent/50 transition-colors resize-none"
            />
          </div>

          {/* LinkedIn URL */}
          <div>
            <a
              href={contact.linkedin_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm text-muted hover:text-accent transition-colors"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
              </svg>
              View on LinkedIn
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

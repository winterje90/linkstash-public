"use client";

import { useState } from "react";
import { Post } from "@/lib/types";

interface PostDetailProps {
  post: Post;
  onClose: () => void;
  onUpdate: (post: Post) => void;
  onDelete: (id: string) => void;
}

export default function PostDetail({ post, onClose, onUpdate, onDelete }: PostDetailProps) {
  const [notes, setNotes] = useState(post.notes);
  const [category, setCategory] = useState(post.category);
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState(post.tags);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/posts/${post.id}`, {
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
    if (!confirm("Delete this post permanently?")) return;
    try {
      const res = await fetch(`/api/posts/${post.id}`, { method: "DELETE" });
      if (res.ok) onDelete(post.id);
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
              Post Detail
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
          {/* Author & Date */}
          <div>
            <p className="text-accent font-medium" style={{ fontFamily: "var(--font-mono)" }}>
              {post.author_name}
            </p>
            <p className="text-xs text-muted-dim mt-1" style={{ fontFamily: "var(--font-mono)" }}>
              {new Date(post.created_at).toLocaleDateString("en-US", {
                weekday: "short",
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </p>
          </div>

          {/* Summary */}
          <div>
            <label className="text-xs uppercase tracking-wider text-muted-dim mb-2 block" style={{ fontFamily: "var(--font-mono)" }}>
              Summary
            </label>
            <p className="text-foreground text-sm leading-relaxed">{post.summary}</p>
          </div>

          {/* Full Text */}
          <div>
            <label className="text-xs uppercase tracking-wider text-muted-dim mb-2 block" style={{ fontFamily: "var(--font-mono)" }}>
              Full Post
            </label>
            <p className="text-foreground/80 text-sm leading-relaxed whitespace-pre-wrap">
              {post.post_text}
            </p>
          </div>

          {/* Links */}
          {post.links.length > 0 && (
            <div>
              <label className="text-xs uppercase tracking-wider text-muted-dim mb-2 block" style={{ fontFamily: "var(--font-mono)" }}>
                Links
              </label>
              <div className="space-y-1">
                {post.links.map((link, i) => (
                  <a
                    key={i}
                    href={link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-sm text-accent hover:text-accent-dim truncate transition-colors"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    {link}
                  </a>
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
              placeholder="e.g. Career, Technology..."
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
              placeholder="Add your personal notes..."
              className="w-full bg-surface-hover border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-dim focus:outline-none focus:border-accent/50 transition-colors resize-none"
            />
          </div>

          {/* LinkedIn URL */}
          <div>
            <a
              href={post.linkedin_url}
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

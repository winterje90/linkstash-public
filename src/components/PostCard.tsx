"use client";

import { Post } from "@/lib/types";

interface PostCardProps {
  post: Post;
  onSelect: (post: Post) => void;
  onToggleStar: (post: Post) => void;
}

export default function PostCard({ post, onSelect, onToggleStar }: PostCardProps) {
  return (
    <article
      onClick={() => onSelect(post)}
      className="group relative bg-surface border border-border rounded-xl p-5 cursor-pointer
        hover:border-border-hover hover:bg-surface-hover transition-all duration-300
        opacity-0 animate-fade-in"
    >
      {/* Star button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onToggleStar(post);
        }}
        className="absolute top-4 right-4 p-1 text-muted-dim hover:text-star transition-colors"
        aria-label={post.is_starred ? "Unstar post" : "Star post"}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill={post.is_starred ? "var(--star)" : "none"}
          stroke={post.is_starred ? "var(--star)" : "currentColor"}
          strokeWidth="1.5"
        >
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      </button>

      {/* Author */}
      <p
        className="text-sm font-medium text-accent tracking-wide mb-2"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        {post.author_name || "Unknown Author"}
      </p>

      {/* Summary */}
      <p className="text-foreground text-sm leading-relaxed mb-3 line-clamp-3 pr-6">
        {post.summary || post.post_text.slice(0, 200)}
      </p>

      {/* Tags */}
      {post.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {post.tags.slice(0, 4).map((tag) => (
            <span
              key={tag}
              className="px-2 py-0.5 text-xs rounded-full bg-accent-glow text-accent-dim border border-accent/10"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {tag}
            </span>
          ))}
          {post.tags.length > 4 && (
            <span className="text-xs text-muted-dim">+{post.tags.length - 4}</span>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-dim">
          {post.category && (
            <span className="text-muted">{post.category}</span>
          )}
        </span>
        <time
          className="text-xs text-muted-dim"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {new Date(post.created_at).toLocaleDateString("en-US", {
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

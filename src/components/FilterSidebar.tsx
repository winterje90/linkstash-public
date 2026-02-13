"use client";

import { useState, useEffect } from "react";

interface FilterSidebarProps {
  onFilterChange: (filters: {
    search: string;
    tags: string[];
    category: string;
    starred: boolean;
  }) => void;
  allTags: string[];
  allCategories: string[];
}

export default function FilterSidebar({ onFilterChange, allTags, allCategories }: FilterSidebarProps) {
  const [search, setSearch] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [category, setCategory] = useState("");
  const [starred, setStarred] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => {
      onFilterChange({ search, tags: selectedTags, category, starred });
    }, 300);
    return () => clearTimeout(timeout);
  }, [search, selectedTags, category, starred, onFilterChange]);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const clearAll = () => {
    setSearch("");
    setSelectedTags([]);
    setCategory("");
    setStarred(false);
  };

  const hasFilters = search || selectedTags.length > 0 || category || starred;

  return (
    <div className="space-y-6">
      {/* Search */}
      <div>
        <label className="text-xs uppercase tracking-wider text-muted-dim mb-2 block" style={{ fontFamily: "var(--font-mono)" }}>
          Search
        </label>
        <div className="relative">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-dim"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search posts..."
            className="w-full bg-surface-hover border border-border rounded-lg pl-9 pr-3 py-2 text-sm text-foreground placeholder:text-muted-dim focus:outline-none focus:border-accent/50 transition-colors"
          />
        </div>
      </div>

      {/* Starred Toggle */}
      <div>
        <button
          onClick={() => setStarred(!starred)}
          className={`flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm transition-all duration-200 ${
            starred
              ? "bg-accent-glow border border-accent/20 text-accent"
              : "border border-border text-muted hover:text-foreground hover:border-border-hover"
          }`}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill={starred ? "var(--star)" : "none"}
            stroke={starred ? "var(--star)" : "currentColor"}
            strokeWidth="1.5"
          >
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
          </svg>
          Starred Only
        </button>
      </div>

      {/* Category */}
      {allCategories.length > 0 && (
        <div>
          <label className="text-xs uppercase tracking-wider text-muted-dim mb-2 block" style={{ fontFamily: "var(--font-mono)" }}>
            Category
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full bg-surface-hover border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:border-accent/50 transition-colors appearance-none"
          >
            <option value="">All Categories</option>
            {allCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Tags */}
      {allTags.length > 0 && (
        <div>
          <label className="text-xs uppercase tracking-wider text-muted-dim mb-2 block" style={{ fontFamily: "var(--font-mono)" }}>
            Tags
          </label>
          <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto">
            {allTags.map((tag) => (
              <button
                key={tag}
                onClick={() => toggleTag(tag)}
                className={`px-2 py-0.5 text-xs rounded-full transition-all duration-200 ${
                  selectedTags.includes(tag)
                    ? "bg-accent text-background font-medium"
                    : "bg-surface-hover border border-border text-muted hover:text-foreground hover:border-border-hover"
                }`}
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Clear Filters */}
      {hasFilters && (
        <button
          onClick={clearAll}
          className="w-full px-3 py-2 text-xs rounded-lg border border-border text-muted hover:text-foreground hover:border-border-hover transition-colors"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          Clear All Filters
        </button>
      )}
    </div>
  );
}

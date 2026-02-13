"use client";

import { useState, useEffect, useCallback } from "react";
import { Post } from "@/lib/types";
import PostCard from "@/components/PostCard";
import PostDetail from "@/components/PostDetail";
import FilterSidebar from "@/components/FilterSidebar";

export default function PostsPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [filters, setFilters] = useState({
    search: "",
    tags: [] as string[],
    category: "",
    starred: false,
  });

  const allTags = [...new Set(posts.flatMap((p) => p.tags))].sort();
  const allCategories = [...new Set(posts.map((p) => p.category).filter(Boolean))].sort();

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("page", page.toString());
      params.set("limit", "20");
      if (filters.search) params.set("search", filters.search);
      if (filters.tags.length) params.set("tags", filters.tags.join(","));
      if (filters.category) params.set("category", filters.category);
      if (filters.starred) params.set("starred", "true");

      const res = await fetch(`/api/posts?${params.toString()}`);
      const data = await res.json();
      setPosts(data.posts || []);
      setTotal(data.total || 0);
    } catch (err) {
      console.error("Failed to fetch posts:", err);
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const handleFilterChange = useCallback(
    (newFilters: typeof filters) => {
      setFilters(newFilters);
      setPage(1);
    },
    []
  );

  const handleToggleStar = async (post: Post) => {
    try {
      const res = await fetch(`/api/posts/${post.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_starred: !post.is_starred }),
      });
      if (res.ok) {
        const updated = await res.json();
        setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        if (selectedPost?.id === updated.id) setSelectedPost(updated);
      }
    } catch (err) {
      console.error("Failed to toggle star:", err);
    }
  };

  const handleUpdate = (updated: Post) => {
    setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    setSelectedPost(updated);
  };

  const handleDelete = (id: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== id));
    setSelectedPost(null);
  };

  const totalPages = Math.ceil(total / 20);

  return (
    <div className="flex h-full">
      {/* Filter Sidebar */}
      <div className="w-64 shrink-0 border-r border-border p-5 overflow-y-auto">
        <h2
          className="text-lg font-semibold text-foreground mb-5"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Filters
        </h2>
        <FilterSidebar
          onFilterChange={handleFilterChange}
          allTags={allTags}
          allCategories={allCategories}
        />
      </div>

      {/* Posts Grid */}
      <div className="flex-1 overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1
                className="text-2xl font-semibold text-foreground"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Saved Posts
              </h1>
              <p className="text-xs text-muted-dim mt-1" style={{ fontFamily: "var(--font-mono)" }}>
                {total} post{total !== 1 ? "s" : ""} in your collection
              </p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="flex items-center gap-3 text-muted">
                <div className="w-4 h-4 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
                <span className="text-sm" style={{ fontFamily: "var(--font-mono)" }}>Loading posts...</span>
              </div>
            </div>
          ) : posts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-16 h-16 rounded-2xl bg-surface border border-border flex items-center justify-center mb-4">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--muted-dim)" strokeWidth="1.5">
                  <path d="M21 8V21H3V8" />
                  <path d="M1 3H23V8H1Z" />
                  <path d="M10 12H14" />
                </svg>
              </div>
              <p className="text-foreground font-medium mb-1" style={{ fontFamily: "var(--font-display)" }}>
                No posts yet
              </p>
              <p className="text-sm text-muted max-w-xs">
                Save your first LinkedIn post using the Chrome extension to get started.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {posts.map((post, i) => (
                  <div key={post.id} className={`stagger-${(i % 6) + 1}`}>
                    <PostCard
                      post={post}
                      onSelect={setSelectedPost}
                      onToggleStar={handleToggleStar}
                    />
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-8">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="px-3 py-1.5 text-xs rounded-lg border border-border text-muted hover:text-foreground hover:border-border-hover transition-colors disabled:opacity-30"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    Prev
                  </button>
                  <span className="text-xs text-muted-dim px-3" style={{ fontFamily: "var(--font-mono)" }}>
                    {page} / {totalPages}
                  </span>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="px-3 py-1.5 text-xs rounded-lg border border-border text-muted hover:text-foreground hover:border-border-hover transition-colors disabled:opacity-30"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Post Detail Slide-over */}
      {selectedPost && (
        <PostDetail
          post={selectedPost}
          onClose={() => setSelectedPost(null)}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}

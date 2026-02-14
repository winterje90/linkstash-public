"use client";

import { useState, useEffect, useCallback } from "react";
import { Contact } from "@/lib/types";
import ContactCard from "@/components/ContactCard";
import ContactDetail from "@/components/ContactDetail";
import FilterSidebar from "@/components/FilterSidebar";

export default function PeoplePage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [filters, setFilters] = useState({
    search: "",
    tags: [] as string[],
    category: "",
    starred: false,
  });

  const allTags = [...new Set(contacts.flatMap((c) => c.tags))].sort();
  const allCategories = [...new Set(contacts.map((c) => c.category).filter(Boolean))].sort();

  const fetchContacts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("page", page.toString());
      params.set("limit", "20");
      if (filters.search) params.set("search", filters.search);
      if (filters.tags.length) params.set("tags", filters.tags.join(","));
      if (filters.category) params.set("category", filters.category);
      if (filters.starred) params.set("starred", "true");

      const res = await fetch(`/api/contacts?${params.toString()}`);
      const data = await res.json();
      setContacts(data.contacts || []);
      setTotal(data.total || 0);
    } catch (err) {
      console.error("Failed to fetch contacts:", err);
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  const handleFilterChange = useCallback(
    (newFilters: typeof filters) => {
      setFilters(newFilters);
      setPage(1);
    },
    []
  );

  const handleToggleStar = async (contact: Contact) => {
    try {
      const res = await fetch(`/api/contacts/${contact.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_starred: !contact.is_starred }),
      });
      if (res.ok) {
        const updated = await res.json();
        setContacts((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
        if (selectedContact?.id === updated.id) setSelectedContact(updated);
      }
    } catch (err) {
      console.error("Failed to toggle star:", err);
    }
  };

  const handleUpdate = (updated: Contact) => {
    setContacts((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    setSelectedContact(updated);
  };

  const handleDelete = (id: string) => {
    setContacts((prev) => prev.filter((c) => c.id !== id));
    setSelectedContact(null);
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

      {/* Contacts Grid */}
      <div className="flex-1 overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1
                className="text-2xl font-semibold text-foreground"
                style={{ fontFamily: "var(--font-display)" }}
              >
                People
              </h1>
              <p className="text-xs text-muted-dim mt-1" style={{ fontFamily: "var(--font-mono)" }}>
                {total} contact{total !== 1 ? "s" : ""} in your network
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
                <span className="text-sm" style={{ fontFamily: "var(--font-mono)" }}>Loading contacts...</span>
              </div>
            </div>
          ) : contacts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-16 h-16 rounded-2xl bg-surface border border-border flex items-center justify-center mb-4">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--muted-dim)" strokeWidth="1.5">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <p className="text-foreground font-medium mb-1" style={{ fontFamily: "var(--font-display)" }}>
                No contacts yet
              </p>
              <p className="text-sm text-muted max-w-xs">
                Save your first LinkedIn contact using the Chrome extension to get started.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {contacts.map((contact, i) => (
                  <div key={contact.id} className={`stagger-${(i % 6) + 1}`}>
                    <ContactCard
                      contact={contact}
                      onSelect={setSelectedContact}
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

      {/* Contact Detail Slide-over */}
      {selectedContact && (
        <ContactDetail
          contact={selectedContact}
          onClose={() => setSelectedContact(null)}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}

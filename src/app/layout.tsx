import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";

export const metadata: Metadata = {
  title: "LinkStash — Your LinkedIn Archive",
  description: "Save, search, and chat with your saved LinkedIn posts",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <div className="flex h-screen overflow-hidden">
          {/* Sidebar */}
          <nav className="w-60 shrink-0 border-r border-border flex flex-col bg-surface">
            {/* Logo */}
            <div className="px-6 py-6 border-b border-border">
              <h1
                className="text-2xl tracking-tight text-foreground"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Link<span className="text-accent">Stash</span>
              </h1>

              <p className="text-xs text-muted mt-1 tracking-wide uppercase" style={{ fontFamily: "var(--font-mono)" }}>
                Your LinkedIn Archive
              </p>
            </div>

            {/* Navigation */}
            <div className="flex-1 px-3 py-4 space-y-1">
              <NavLink href="/" icon={<ArchiveIcon />} label="Posts" />
              <NavLink href="/people" icon={<PeopleIcon />} label="People" />
              <NavLink href="/chat" icon={<ChatIcon />} label="Chat" />
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-border">
              <p className="text-xs text-muted-dim" style={{ fontFamily: "var(--font-mono)" }}>
                v1.0
              </p>
            </div>
          </nav>

          {/* Main content */}
          <main className="flex-1 overflow-auto">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}

function NavLink({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-muted hover:text-foreground hover:bg-surface-hover transition-all duration-200 group"
    >
      <span className="text-muted-dim group-hover:text-accent transition-colors duration-200">
        {icon}
      </span>
      {label}
    </Link>
  );
}

function ArchiveIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 8V21H3V8" />
      <path d="M1 3H23V8H1Z" />
      <path d="M10 12H14" />
    </svg>
  );
}

function PeopleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}

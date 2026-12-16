"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { isSoundEnabled, playClick, playHoverTick, setSoundEnabled } from "@/lib/sound";

export interface CommandPaletteProject {
  slug: string;
  title: string;
  status: string;
  hackathon: string | null;
  liveUrl: string | null;
}

interface CommandItem {
  id: string;
  label: string;
  meta: string;
  run: () => void;
}

export function CommandPalette({ projects }: { projects: CommandPaletteProject[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        playClick();
        setOpen((v) => !v);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    const onCustomOpen = () => {
      setQuery("");
      setSelected(0);
      setOpen(true);
    };

    window.addEventListener("keydown", onKey);
    window.addEventListener("pf:open-cmdk", onCustomOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pf:open-cmdk", onCustomOpen);
    };
  }, []);

  const items = useMemo<CommandItem[]>(() => {
    const nav: CommandItem[] = [
      { id: "nav-home", label: "Home", meta: "/", run: () => router.push("/") },
      {
        id: "nav-projects",
        label: "All Projects",
        meta: "/projects",
        run: () => router.push("/projects"),
      },
      { id: "nav-writing", label: "Writing", meta: "/writing", run: () => router.push("/writing") },
      { id: "nav-about", label: "About Apex", meta: "/about", run: () => router.push("/about") },
      { id: "nav-contact", label: "Contact", meta: "/contact", run: () => router.push("/contact") },
      { id: "nav-admin", label: "Admin", meta: "/admin", run: () => router.push("/admin") },
      {
        id: "act-intro",
        label: "Replay 3D ASCII Boot Intro",
        meta: "ACTION",
        run: () => window.dispatchEvent(new CustomEvent("pf:replay-intro")),
      },
      {
        id: "act-sfx",
        label: "Toggle Tactile Sound FX",
        meta: "AUDIO",
        run: () => setSoundEnabled(!isSoundEnabled()),
      },
      {
        id: "red-gh",
        label: "GitHub (/github)",
        meta: "REDIRECT",
        run: () => {
          window.location.href = "/github";
        },
      },
      {
        id: "red-hf",
        label: "Hugging Face (/hf)",
        meta: "REDIRECT",
        run: () => {
          window.location.href = "/hf";
        },
      },
      {
        id: "red-devto",
        label: "dev.to (/devto)",
        meta: "REDIRECT",
        run: () => {
          window.location.href = "/devto";
        },
      },
      {
        id: "red-kaggle",
        label: "Kaggle (/kaggle)",
        meta: "REDIRECT",
        run: () => {
          window.location.href = "/kaggle";
        },
      },
    ];

    const projectItems: CommandItem[] = projects.map((p) => ({
      id: `proj-${p.slug}`,
      label: p.hackathon ? `${p.title} · ${p.hackathon}` : p.title,
      meta: p.status.toUpperCase(),
      run: () => router.push(`/projects/${p.slug}`),
    }));

    const all = [...projectItems, ...nav];
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(q) || item.meta.toLowerCase().includes(q),
    );
  }, [projects, query, router]);

  useEffect(() => {
    setSelected(0);
  }, [query]);

  if (!open) return null;

  const execute = (item: CommandItem | undefined) => {
    if (!item) return;
    playClick();
    setOpen(false);
    item.run();
  };

  return (
    <div
      className="pf-cmdk-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      onClick={() => setOpen(false)}
    >
      <div className="pf-cmdk-modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ padding: 14, borderBottom: "1px solid var(--border-subtle)" }}>
          <input
            type="text"
            className="pf-input"
            placeholder="Jump to project, route, redirect, or action..."
            value={query}
            autoFocus
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                playHoverTick();
                setSelected((s) => (s + 1) % Math.max(1, items.length));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                playHoverTick();
                setSelected((s) => (s - 1 + Math.max(1, items.length)) % Math.max(1, items.length));
              } else if (e.key === "Enter") {
                e.preventDefault();
                execute(items[selected]);
              }
            }}
          />
        </div>

        <ul className="pf-cmdk-list">
          {items.length === 0 ? (
            <li style={{ padding: 16, fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--text-muted)" }}>
              No matching commands.
            </li>
          ) : (
            items.map((item, idx) => (
              <li key={item.id}>
                <button
                  type="button"
                  className="pf-cmdk-item"
                  data-selected={String(idx === selected)}
                  onMouseEnter={() => {
                    setSelected(idx);
                    playHoverTick();
                  }}
                  onClick={() => execute(item)}
                >
                  <span>{item.label}</span>
                  <span style={{ fontSize: 10, color: "var(--text-muted)" }}>{item.meta}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}

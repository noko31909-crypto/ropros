"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import { clsx } from "clsx";
import { Bookmark, ChevronDown, Menu, X } from "lucide-react";
import { buildNav, sectionOf, type NavItem, type NavLink } from "@/lib/nav";
import { common } from "@/lib/i18n/messages/common";
import { useMessages } from "@/components/i18n/locale-provider";
import { LocaleSwitcher } from "@/components/i18n/locale-switcher";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { Logo } from "@/components/brand/logo";
import { Container } from "@/components/ui/container";
import { Avatar } from "@/components/auth/avatar";
import { useAuth } from "@/components/auth/auth-provider";
import { SiteSearch } from "@/components/search/site-search";
import { NotificationBell } from "@/components/notifications/notification-bell";

function MenuLink({ label, href, description, icon: Icon }: NavLink) {
  return (
    <Link href={href} className="group flex gap-3 rounded-xl p-3 transition-colors hover:bg-ink-800">
      {Icon && (
        <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-ink-850 text-fg-muted group-hover:border-accent/40 group-hover:text-accent">
          <Icon className="h-[18px] w-[18px]" aria-hidden />
        </span>
      )}
      <span>
        <span className="block text-sm font-semibold text-fg">{label}</span>
        {description && <span className="mt-0.5 block text-[13px] leading-snug text-fg-muted">{description}</span>}
      </span>
    </Link>
  );
}

/** True when a click landed on a link: menus close then, also when only the ?filter of the same page changes. */
const onLink = (e: ReactMouseEvent) => (e.target as Element).closest("a") !== null;

/** Accessible dropdown: opens on click, closes on Escape, outside click, a chosen link or route change. */
function NavDropdown({ item, active }: { item: Extract<NavItem, { children: unknown }>; active: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onClick); };
  }, [open]);

  const groups = Object.entries(item.children.reduce<Record<string, NavLink[]>>((acc, l) => {
    (acc[l.group ?? ""] ??= []).push(l);
    return acc;
  }, {}));

  return (
    <div ref={ref} className="relative" onClick={(e) => { if (onLink(e)) setOpen(false); }}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)}
        className={clsx("relative inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-colors",
          active || open ? "text-fg" : "text-fg-muted hover:text-fg",
          active && "after:absolute after:inset-x-3 after:-bottom-[15px] after:h-0.5 after:rounded-full after:bg-accent")}>
        {item.label}
        <ChevronDown className={clsx("h-4 w-4 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (groups.length > 1 ? (
        <div className="fixed inset-x-4 top-[4.25rem] z-50 mx-auto max-h-[calc(100dvh-5.5rem)] max-w-5xl animate-fade-up overflow-y-auto overscroll-contain rounded-2xl border border-line bg-ink-900 p-3 shadow-2xl shadow-black/60">
          <div className="grid gap-x-2 gap-y-3 md:grid-cols-3">
            {groups.map(([group, links]) => (
              <div key={group} role="group" aria-label={group}>
                <p className="px-3 pb-1 pt-2 font-mono text-[11px] uppercase tracking-[0.14em] text-fg-subtle">{group}</p>
                {links.map((l) => <MenuLink key={l.href} {...l} />)}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="absolute left-1/2 top-full z-50 mt-3 w-[22rem] -translate-x-1/2 animate-fade-up rounded-2xl border border-line bg-ink-900 p-2 shadow-2xl shadow-black/60">
          {item.children.map((l) => <MenuLink key={l.href} {...l} />)}
        </div>
      ))}
    </div>
  );
}

function AuthChip() {
  const t = useMessages(common);
  const { profile, ready, openAuth } = useAuth();
  if (!ready) return <span className="h-9 w-20 animate-pulse rounded-lg bg-ink-850" aria-hidden />;
  if (!profile) {
    return (
      <span className="hidden sm:inline-flex">
        <button type="button" onClick={() => openAuth()} className="btn btn-primary btn-sm">{t.auth.signIn}</button>
      </span>
    );
  }
  return (
    <Link href="/profile" className="flex items-center gap-3 rounded-xl px-1.5 py-1 transition-colors hover:bg-ink-850" title={`@${profile.name} · ${t.auth.level} ${profile.level}`}>
      <Avatar name={profile.name} level={profile.level} />
    </Link>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const t = useMessages(common);
  const nav = buildNav(t);
  const section = sectionOf(pathname);
  const { profile, openAuth, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(() => setMobileOpen(false), [pathname]);
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setMobileOpen(false); menuButton.current?.focus(); } };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ink-950/80 backdrop-blur-xl">
      <Container className="flex h-16 items-center gap-6">
        <Logo className="py-2.5" />
        <nav aria-label={t.nav.main} className="ml-4 hidden items-center gap-1 xl:flex">
          {nav.map((item) =>
            "href" in item ? (
              <Link key={item.key} href={item.href} aria-current={section === item.key ? "page" : undefined}
                className={clsx("relative inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-colors",
                  section === item.key ? "text-fg after:absolute after:inset-x-3 after:-bottom-[15px] after:h-0.5 after:rounded-full after:bg-accent" : "text-fg-muted hover:text-fg")}>
                {item.label}
                {item.badge && <span className="rounded-full bg-accent-soft px-1.5 py-px font-mono text-[9px] font-semibold uppercase text-accent">{item.badge}</span>}
              </Link>
            ) : (
              <NavDropdown key={item.key} item={item} active={(item.sections ?? [item.key]).includes(section)} />
            ),
          )}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <SiteSearch />
          <div className="hidden sm:block"><LocaleSwitcher /></div>
          <div className="hidden md:block"><ThemeSwitcher /></div>
          <NotificationBell />
          {profile ? (
            <Link href="/profile#saved" aria-label={t.nav.saved}
              className="hidden h-9 w-9 items-center justify-center rounded-lg text-fg-muted transition-colors hover:bg-ink-800 hover:text-fg sm:inline-flex">
              <Bookmark className="h-[18px] w-[18px]" aria-hidden />
            </Link>
          ) : (
            <button type="button" aria-label={t.nav.saved} onClick={() => openAuth()}
              className="hidden h-9 w-9 items-center justify-center rounded-lg text-fg-muted transition-colors hover:bg-ink-800 hover:text-fg sm:inline-flex">
              <Bookmark className="h-[18px] w-[18px]" aria-hidden />
            </button>
          )}
          <AuthChip />
          <button ref={menuButton} type="button" onClick={() => setMobileOpen((v) => !v)} aria-expanded={mobileOpen} aria-controls="mobile-nav" aria-label={mobileOpen ? t.nav.close : t.nav.menu}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-line text-fg xl:hidden">
            {mobileOpen ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
          </button>
        </div>
      </Container>

      {mobileOpen && (
        <div id="mobile-nav" onClick={(e) => { if (onLink(e)) setMobileOpen(false); }}
          className="max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-t border-line bg-ink-950 xl:hidden">
          {/* Below lg the tab bar covers the bottom of the screen, so the last button needs room above it. */}
          <Container className="space-y-6 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] pt-6 lg:pb-6">
            <div className="flex flex-wrap gap-2"><LocaleSwitcher /><ThemeSwitcher /></div>
            {nav.map((item) => (
              <div key={item.key}>
                {"href" in item ? (
                  <Link href={item.href} className="flex items-center gap-3 text-base font-semibold text-fg">
                    <item.icon className="h-5 w-5 text-accent" aria-hidden />{item.label}
                  </Link>
                ) : (
                  <>
                    <p className="flex items-center gap-3 text-base font-semibold text-fg"><item.icon className="h-5 w-5 text-accent" aria-hidden />{item.label}</p>
                    <ul className="ml-2.5 mt-3 space-y-1 border-l border-line pl-4">
                      {item.children.map((c) => (
                        <li key={c.href}><Link href={c.href} className="block rounded-lg px-3 py-2 text-sm text-fg-muted hover:bg-ink-800 hover:text-fg">{c.label}</Link></li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            ))}
            {profile ? (
              <div className="flex items-center gap-3 rounded-xl border border-line p-3">
                <Link href="/profile" className="flex flex-1 items-center gap-3">
                  <Avatar name={profile.name} level={profile.level} />
                  <span className="text-sm font-semibold text-fg">@{profile.name}</span>
                </Link>
                <button type="button" onClick={() => void signOut()} className="min-h-11 px-2 text-sm text-fg-muted hover:text-fg">{t.auth.signOut}</button>
              </div>
            ) : (
              <button type="button" onClick={() => openAuth()} className="btn btn-primary w-full">{t.auth.signIn}</button>
            )}
          </Container>
        </div>
      )}
    </header>
  );
}

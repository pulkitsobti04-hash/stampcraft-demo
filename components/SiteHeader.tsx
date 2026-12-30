"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Collection" },
  { href: "/guides", label: "Guides" },
  { href: "/designer", label: "Designer" },
  { href: "/quote", label: "Quote" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const isHome = pathname === "/";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`z-40 w-full transition-colors duration-200 ${
        isHome
          ? scrolled
            ? "fixed top-0 left-0 border-b border-white/18 bg-[#121319]/96 text-white backdrop-blur-md"
            : "fixed top-0 left-0 border-b border-white/18 bg-[#0e1015]/68 text-white backdrop-blur-md"
          : "sticky top-0 border-b border-line bg-sheet text-ink"
      }`}
    >
      <div className="mx-auto flex h-[66px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-md py-1 transition-opacity hover:opacity-85"
          onClick={() => setMenuOpen(false)}
        >
          <span
            aria-hidden="true"
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border ${
              isHome
                ? "border-white/30 bg-white/10 text-white"
                : "border-ink bg-ink text-white"
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 11V7a3 3 0 0 1 6 0v4" />
              <path d="M5 14h14v3H5z" />
              <path d="M4 20h16" />
            </svg>
          </span>
          <span className="font-poster text-xl tracking-wide uppercase">
            StampCraft Demo
          </span>
        </Link>

        {/* Centered editorial nav links */}
        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`inline-flex min-h-[44px] items-center rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                  isHome
                    ? isActive
                      ? "bg-white/22 font-semibold text-white"
                      : "text-white/95 hover:bg-white/14 hover:text-white"
                    : isActive
                      ? "bg-paper font-semibold text-ink"
                      : "text-ink-muted hover:bg-paper hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right CTA pill */}
        <div className="hidden md:block">
          <Link
            href="/designer"
            className={`desk-btn inline-flex min-h-[44px] items-center rounded-full px-5 py-2 text-xs font-semibold tracking-wider uppercase ${
              isHome
                ? "border border-white/25 bg-white text-[#121319] shadow-sm hover:bg-white/90"
                : "bg-ink text-white hover:bg-ink/85"
            }`}
          >
            Design stamp
          </Link>
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border md:hidden ${
            isHome
              ? "border-white/25 bg-white/10 text-white"
              : "border-line-strong bg-sheet text-ink"
          }`}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            {menuOpen ? (
              <>
                <path d="M6 6l12 12" />
                <path d="M18 6l-12 12" />
              </>
            ) : (
              <>
                <path d="M4 7h16" />
                <path d="M4 12h16" />
                <path d="M4 17h16" />
              </>
            )}
          </svg>
        </button>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <nav
          id="mobile-nav"
          aria-label="Mobile navigation"
          className={`border-t px-4 py-3 md:hidden ${
            isHome
              ? "border-white/15 bg-[#14141a]/95 text-white"
              : "border-line bg-sheet text-ink"
          }`}
        >
          <ul className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => setMenuOpen(false)}
                    className={`flex min-h-[44px] items-center rounded-lg px-3.5 py-2 text-base font-medium ${
                      isHome
                        ? isActive
                          ? "bg-white/15 font-semibold text-white"
                          : "text-white/80 hover:bg-white/10"
                        : isActive
                          ? "bg-paper font-semibold text-ink"
                          : "text-ink-muted hover:bg-paper"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </header>
  );
}

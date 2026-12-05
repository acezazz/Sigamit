"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/features", label: "Features" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/faq", label: "FAQ" },
] as const;

export function PublicNav({ signedIn = false }: { signedIn?: boolean }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Main navigation" className="public-nav">
      {LINKS.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className="public-nav-link"
          aria-current={pathname === link.href ? "page" : undefined}
        >
          {link.label}
        </Link>
      ))}
      {signedIn ? (
        <>
          <Link href="/settings" className="public-nav-link">
            Settings
          </Link>
          <Link className="btn btn-primary btn-sm" href="/dashboard">
            Back to Overview
          </Link>
        </>
      ) : (
        <>
          <Link href="/login" className="public-nav-link">
            Log in
          </Link>
          <Link className="btn btn-primary btn-sm" href="/register">
            Create account
          </Link>
        </>
      )}
    </nav>
  );
}

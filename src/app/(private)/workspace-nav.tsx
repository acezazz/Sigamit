"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Drawer } from "@/components/drawer";
import { WorkspaceIcon, type WorkspaceIconName } from "@/components/workspace-icon";

type NavItem = {
  href: string;
  label: string;
  icon: WorkspaceIconName;
  match: (path: string) => boolean;
};

const WORKSPACE_ITEMS: readonly NavItem[] = [
  {
    href: "/dashboard",
    label: "Overview",
    icon: "overview",
    match: (path) => path === "/dashboard",
  },
  {
    href: "/garage",
    label: "My Garage",
    icon: "garage",
    match: (path) => path === "/garage" || path.startsWith("/vehicles/") || path === "/onboarding",
  },
  {
    href: "/finances",
    label: "Finances",
    icon: "expense",
    match: (path) => path.startsWith("/finances"),
  },
  {
    href: "/reminders",
    label: "Reminders",
    icon: "maintenance",
    match: (path) => path.startsWith("/reminders"),
  },
  {
    href: "/documents",
    label: "Documents",
    icon: "document",
    match: (path) => path.startsWith("/documents"),
  },
  {
    href: "/insights",
    label: "Insights",
    icon: "overview",
    match: (path) => path.startsWith("/insights"),
  },
  {
    href: "/garage/archived",
    label: "Archived",
    icon: "archive",
    match: (path) => path.startsWith("/garage/archived"),
  },
];

const ACCOUNT_ITEMS: readonly NavItem[] = [
  {
    href: "/settings",
    label: "Settings",
    icon: "settings",
    match: (path) => path.startsWith("/settings"),
  },
  {
    href: "/settings#support",
    label: "Help & Support",
    icon: "help",
    match: () => false,
  },
];

const MOBILE_ITEMS: readonly NavItem[] = [
  {
    href: "/dashboard",
    label: "Overview",
    icon: "overview",
    match: (path) => path === "/dashboard",
  },
  {
    href: "/garage",
    label: "Vehicles",
    icon: "garage",
    match: (path) => path === "/garage" || path.startsWith("/vehicles/") || path === "/onboarding",
  },
  {
    href: "/reminders",
    label: "Reminders",
    icon: "maintenance",
    match: (path) => path.startsWith("/reminders"),
  },
];

const MORE_ITEMS: readonly NavItem[] = [
  {
    href: "/finances",
    label: "Finances",
    icon: "expense",
    match: (path) => path.startsWith("/finances"),
  },
  {
    href: "/documents",
    label: "Documents",
    icon: "document",
    match: (path) => path.startsWith("/documents"),
  },
  {
    href: "/insights",
    label: "Insights",
    icon: "overview",
    match: (path) => path.startsWith("/insights"),
  },
  {
    href: "/garage/archived",
    label: "Archived",
    icon: "archive",
    match: (path) => path.startsWith("/garage/archived"),
  },
  {
    href: "/settings",
    label: "Settings",
    icon: "settings",
    match: (path) => path.startsWith("/settings"),
  },
];

export function MobileLogAction({
  className,
  iconSize = 16,
  label = "Log",
}: {
  className: string;
  iconSize?: number;
  label?: string;
}) {
  const path = usePathname();
  const router = useRouter();
  const onVehiclePage = /^\/vehicles\/[^/]+$/.test(path);

  if (onVehiclePage) {
    return (
      <button
        type="button"
        className={className}
        onClick={() => {
          const ev = new CustomEvent("sigamit:open-add-record", {
            cancelable: true,
            detail: { kind: "maintenance" },
          });
          const notHandled = window.dispatchEvent(ev);
          if (notHandled) {
            router.push("/dashboard?log=1");
          }
        }}
      >
        <WorkspaceIcon name="plus" size={iconSize} />
        <span>{label}</span>
      </button>
    );
  }

  return (
    <Link href="/dashboard?log=1" className={className}>
      <WorkspaceIcon name="plus" size={iconSize} />
      <span>{label}</span>
    </Link>
  );
}

export function WorkspaceSidebarNav() {
  const path = usePathname();

  return (
    <nav aria-label="Workspace navigation" className="sidebar-nav">
      <div className="sidebar-group">
        <p className="sidebar-heading">Workspace</p>
        {WORKSPACE_ITEMS.map((item) => {
          const active = item.match(path);
          return (
            <Link
              key={item.href}
              href={item.href}
              className="sidebar-link"
              data-active={active}
              aria-current={active ? "page" : undefined}
            >
              <WorkspaceIcon name={item.icon} size={18} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>

      <div className="sidebar-group">
        <p className="sidebar-heading">Account</p>
        {ACCOUNT_ITEMS.map((item) => {
          const active = item.match(path);
          return (
            <Link
              key={item.href}
              href={item.href}
              className="sidebar-link"
              data-active={active}
              aria-current={active ? "page" : undefined}
            >
              <WorkspaceIcon name={item.icon} size={18} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function WorkspaceMobileNav() {
  const path = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreActive = MORE_ITEMS.some((item) => item.match(path));

  return (
    <>
      <nav aria-label="Mobile workspace navigation" className="mobile-bottom-nav">
        {MOBILE_ITEMS.slice(0, 2).map((item) => {
          const active = item.match(path);
          return (
            <Link
              key={item.href}
              href={item.href}
              className="mobile-nav-item"
              data-active={active}
              aria-current={active ? "page" : undefined}
            >
              <WorkspaceIcon name={item.icon} size={19} />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <MobileLogAction className="mobile-nav-item mobile-nav-accent" iconSize={19} label="Log" />

        {MOBILE_ITEMS.slice(2).map((item) => {
          const active = item.match(path);
          return (
            <Link
              key={item.href}
              href={item.href}
              className="mobile-nav-item"
              data-active={active}
              aria-current={active ? "page" : undefined}
            >
              <WorkspaceIcon name={item.icon} size={19} />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          className="mobile-nav-item"
          data-active={moreActive}
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen(true)}
        >
          <WorkspaceIcon name="settings" size={19} />
          <span>More</span>
        </button>
      </nav>

      <Drawer
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        title="More workspaces"
        subtitle="Finances, documents, insights, and settings"
      >
        <nav aria-label="Additional workspaces" className="sidebar-group">
          {MORE_ITEMS.map((item) => {
            const active = item.match(path);
            return (
              <Link
                key={item.href}
                href={item.href}
                className="sidebar-link"
                data-active={active}
                aria-current={active ? "page" : undefined}
                onClick={() => setMoreOpen(false)}
              >
                <WorkspaceIcon name={item.icon} size={18} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </Drawer>
    </>
  );
}

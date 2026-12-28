"use client";

import { Building2, CheckSquare, LayoutDashboard, LogOut, Menu, Settings, SquareKanban, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog } from "radix-ui";
import { useState, type ReactNode } from "react";
import { logout } from "@/actions/auth";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/contacts", label: "Contacts", icon: Users },
  { href: "/companies", label: "Companies", icon: Building2 },
  { href: "/pipeline", label: "Pipeline", icon: SquareKanban },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/settings", label: "Settings", icon: Settings },
];

type ShellProps = { name: string; role: string; overdue: number; children: ReactNode };

function Brand() {
  return (
    <Link href="/dashboard" className="flex items-center gap-2 font-display text-2xl font-bold text-white">
      <span className="h-6 w-1.5 rounded-sm bg-signal" aria-hidden />
      DepoFlow
    </Link>
  );
}

function Nav({ name, role, overdue, onNavigate }: Omit<ShellProps, "children"> & { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <>
      <nav aria-label="Main" className="mt-6 flex-1">
        <ul className="grid gap-1">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`) || (href === "/pipeline" && pathname.startsWith("/deals"));
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-md border-l-4 border-transparent px-3 py-2.5 text-[15px] text-white/75 hover:bg-depot-soft hover:text-white",
                    active && "border-signal bg-depot-soft font-medium text-white",
                  )}
                >
                  <Icon className="size-[18px]" aria-hidden />
                  {label}
                  {href === "/tasks" && overdue > 0 && (
                    <span className="ml-auto rounded bg-signal px-1.5 text-xs font-semibold text-depot">
                      {overdue}
                      <span className="sr-only"> overdue</span>
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="border-t border-white/15 pt-3 text-sm text-white">
        <p className="truncate font-medium">{name}</p>
        <p className="text-white/60">{role}</p>
        <form action={logout}>
          <button type="submit" className="mt-2 flex items-center gap-2 rounded-md py-1.5 text-white/75 hover:text-white">
            <LogOut className="size-4" aria-hidden /> Log out
          </button>
        </form>
      </div>
    </>
  );
}

export function AppShell({ children, ...nav }: ShellProps) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="hidden bg-depot lg:block">
        <div className="sticky top-0 flex h-dvh flex-col p-4">
          <Brand />
          <Nav {...nav} />
        </div>
      </aside>
      <header className="sticky top-0 z-30 flex items-center justify-between bg-depot px-4 py-3 lg:hidden">
        <Brand />
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Trigger className="rounded-md p-2 text-white" aria-label="Open menu">
            <Menu />
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-40 bg-depot/60" />
            <Dialog.Content aria-describedby={undefined} className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col overflow-y-auto bg-depot p-4">
              <Dialog.Title className="sr-only">Menu</Dialog.Title>
              <div className="flex items-center justify-between">
                <Brand />
                <Dialog.Close className="p-1 text-white" aria-label="Close menu">
                  <X />
                </Dialog.Close>
              </div>
              <Nav {...nav} onNavigate={() => setOpen(false)} />
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </header>
      <main className="mx-auto w-full min-w-0 max-w-[90rem] p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}

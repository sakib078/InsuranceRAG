"use client";

import { Ellipsis, LogOut, Scale, SquarePen } from "lucide-react";
import { DropdownMenu, Popover } from "radix-ui";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { health } from "@/lib/api";

interface HeaderProps {
  onNewChat: () => void;
  onLogout: () => void;
}

/** Name on the left; New chat and Log out on the right, Log out in a ⋯ menu on phones. */
export function SiteHeader({ onNewChat, onLogout }: HeaderProps) {
  useEffect(() => {
    health().catch(() => undefined);
  }, []);

  return (
    <header className="sticky top-0 z-20 border-b bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-3 px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
            <Scale className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm leading-none font-semibold">InsuranceRAG</p>
            <p className="mt-1 truncate text-xs text-muted-foreground">
              Ontario auto insurance rules
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <Button
            variant="ghost"
            onClick={onNewChat}
            className="pointer-coarse:h-11 max-sm:size-11 max-sm:px-0"
          >
            <SquarePen />
            <span className="max-sm:sr-only">New chat</span>
          </Button>
          <Button variant="outline" onClick={onLogout} className="pointer-coarse:h-11 max-sm:hidden">
            <LogOut />
            Log out
          </Button>
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <Button variant="ghost" size="icon" className="size-11 sm:hidden" aria-label="More">
                <Ellipsis />
              </Button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="end"
                sideOffset={6}
                className="z-30 min-w-40 rounded-lg border bg-popover p-1 text-popover-foreground shadow-md data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
              >
                <DropdownMenu.Item
                  onSelect={onLogout}
                  className="flex h-11 cursor-pointer items-center gap-2 rounded-md px-3 text-sm outline-none data-[highlighted]:bg-accent"
                >
                  <LogOut className="size-4" />
                  Log out
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
      </div>
    </header>
  );
}

const LINK =
  "inline-flex items-center justify-center rounded-sm py-2 underline-offset-4 hover:text-foreground hover:underline pointer-coarse:min-h-11 pointer-coarse:min-w-11 max-sm:min-h-11 max-sm:min-w-11";
const Dot = ({ className = "" }: { className?: string }) => (
  <span aria-hidden className={`text-muted-foreground/50 ${className}`}>
    ·
  </span>
);

/** One line on wide screens, two on phones: the required statements, then Privacy and source. */
export function SiteFooter() {
  return (
    <footer className="mx-auto w-full max-w-3xl px-4 pt-4">
      <p className="flex flex-wrap items-center justify-center gap-x-2 text-center text-xs text-muted-foreground">
        <span className="sm:hidden">Not advice</span>
        <span className="max-sm:hidden">Not legal or insurance advice</span>
        <Dot />
        <span>Not an official version of the law</span>
        <Dot className="max-sm:hidden" />
        <span className="flex items-center justify-center gap-x-2 max-sm:basis-full">
          <Popover.Root>
            <Popover.Trigger className={LINK}>Privacy</Popover.Trigger>
            <Popover.Portal>
              <Popover.Content
                side="top"
                sideOffset={8}
                collisionPadding={16}
                className="z-30 w-80 max-w-[calc(100vw-2rem)] rounded-lg border bg-popover p-4 text-sm leading-6 text-popover-foreground shadow-md data-[state=open]:animate-in data-[state=open]:fade-in-0"
              >
                <p className="font-medium">Privacy</p>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-muted-foreground">
                  <li>
                    Names, policy and claim numbers and other personal details are removed before
                    your question reaches Google Vertex AI, which runs on a global endpoint.
                  </li>
                  <li>Request logs are kept for 30 days, then deleted.</li>
                  <li>Your chat is not saved: reloading the page clears it.</li>
                </ul>
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
          <Dot />
          <a
            href="https://github.com/sakib078/InsuranceRAG"
            target="_blank"
            rel="noreferrer"
            className={LINK}
          >
            Source code
          </a>
        </span>
      </p>
    </footer>
  );
}

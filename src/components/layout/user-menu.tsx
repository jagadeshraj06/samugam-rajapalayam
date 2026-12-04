"use client";

import { useRouter } from "next/navigation";
import { Lock, Settings } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { lockAction } from "@/lib/actions/auth";
import { initials, type SessionUser } from "@/lib/auth-shared";

export function UserMenu({ user }: { user: SessionUser }) {
  const router = useRouter();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="rounded-full outline-none ring-offset-2 focus-visible:ring-2 focus-visible:ring-maroon/30">
        <Avatar className="size-9 border border-border">
          <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">
            {initials(user.fullName)}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={10}
        className="z-[80] w-56 rounded-2xl border border-border/80 bg-white p-2 shadow-[0_12px_40px_-12px_rgba(20,20,20,0.28)] ring-0"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-3 py-2 font-normal">
            <div className="flex flex-col gap-0.5">
              <span className="font-semibold">{user.fullName}</span>
              <span className="text-xs text-muted-foreground">App unlocked</span>
            </div>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator className="mx-2 my-1.5" />
        <DropdownMenuGroup>
          <DropdownMenuItem
            className="cursor-pointer gap-2.5 rounded-xl px-3 py-2.5"
            onClick={() => router.push("/settings")}
          >
            <span className="grid size-8 place-items-center rounded-lg bg-cream text-maroon">
              <Settings className="size-4" />
            </span>
            Settings
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator className="mx-2 my-1.5" />
        <form action={lockAction}>
          <button
            type="submit"
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-maroon outline-hidden hover:bg-maroon/10"
          >
            <span className="grid size-8 place-items-center rounded-lg bg-maroon/10 text-maroon">
              <Lock className="size-4" />
            </span>
            Lock app
          </button>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

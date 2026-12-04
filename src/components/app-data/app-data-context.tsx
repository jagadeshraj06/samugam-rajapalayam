"use client";

import { createContext, useContext } from "react";
import type { AppSnapshot } from "@/lib/app-data/types";

export const AppDataContext = createContext<AppSnapshot | null>(null);

export function useAppData(): AppSnapshot {
  const data = useContext(AppDataContext);
  if (!data) {
    throw new Error("useAppData must be used within AppDataProvider");
  }
  return data;
}

export function useAppDataOptional(): AppSnapshot | null {
  return useContext(AppDataContext);
}
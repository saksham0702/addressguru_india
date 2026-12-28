"use client";

import React, { ReactNode } from "react";
import { ToastProvider } from "./ToastProvider";
import { AuthProvider } from "./AuthProvider";
import { ListingsProvider } from "./ListingsProvider";
import { ClassifiedsProvider } from "./ClassifiedsProvider";
import { LoginPopupModal } from "@/components/auth/LoginPopupModal";
import type { Category, LocationCity } from "@/types";

export function AppProviders({
  children,
  initialCities = [],
  initialCategories = [],
}: {
  children: ReactNode;
  initialCities?: LocationCity[];
  initialCategories?: Category[];
}) {
  return (
    <ToastProvider>
      <AuthProvider>
        <ListingsProvider>
          <ClassifiedsProvider
            initialCities={initialCities}
            initialCategories={initialCategories}
          >
            {children}
            <LoginPopupModal />
          </ClassifiedsProvider>
        </ListingsProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

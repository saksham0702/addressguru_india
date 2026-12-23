"use client";

import React, { ReactNode } from "react";
import { ToastProvider } from "./ToastProvider";
import { AuthProvider } from "./AuthProvider";
import { ListingsProvider } from "./ListingsProvider";
import { ClassifiedsProvider } from "./ClassifiedsProvider";
import { LoginPopupModal } from "@/components/auth/LoginPopupModal";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <AuthProvider>
        <ListingsProvider>
          <ClassifiedsProvider>
            {children}
            <LoginPopupModal />
          </ClassifiedsProvider>
        </ListingsProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

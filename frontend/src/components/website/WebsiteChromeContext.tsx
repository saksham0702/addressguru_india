"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

interface WebsiteChromeContextValue {
  isDetailMobileMode: boolean;
  setDetailMobileMode: (val: boolean) => void;
}

const WebsiteChromeContext = createContext<WebsiteChromeContextValue>({
  isDetailMobileMode: false,
  setDetailMobileMode: () => {},
});

export function WebsiteChromeProvider({ children }: { children: React.ReactNode }) {
  const [isDetailMobileMode, setDetailMobileMode] = useState(false);
  return (
    <WebsiteChromeContext.Provider value={{ isDetailMobileMode, setDetailMobileMode }}>
      {children}
    </WebsiteChromeContext.Provider>
  );
}

export function useWebsiteChromeState() {
  return useContext(WebsiteChromeContext);
}

export function useWebsiteDetailChrome(active: boolean) {
  const { setDetailMobileMode } = useContext(WebsiteChromeContext);
  useEffect(() => {
    setDetailMobileMode(active);
    return () => setDetailMobileMode(false);
  }, [active, setDetailMobileMode]);
}

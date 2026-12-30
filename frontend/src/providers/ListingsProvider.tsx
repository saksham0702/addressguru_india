"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { usePathname } from "next/navigation";
import { BusinessListing, FollowUpEntry, LeadStatus, ListingStatus } from "@/types";
import { businessService, GetListingsParams } from "@/services/business.service";
import { apiClient } from "@/lib/http/apiClient";
import { useAuth } from "./AuthProvider";
import { useToast } from "./ToastProvider";

interface ListingsContextType {
  listings: BusinessListing[];
  myListings: BusinessListing[];
  loading: boolean;
  total: number;
  totalPages: number;
  page: number;
  pendingCount: number;
  statusCounts: { all: number; approved: number; pending: number; rejected: number };
  fetchListings: (params?: GetListingsParams) => Promise<void>;
  fetchMyListings: () => Promise<void>;
  createListing: (data: Partial<BusinessListing>) => Promise<BusinessListing>;
  updateListing: (id: string, data: Partial<BusinessListing>) => Promise<BusinessListing | null>;
  updateStatus: (id: string, status: ListingStatus, reason?: string) => Promise<boolean>;
  approveListing: (id: string) => Promise<boolean>;
  rejectListing: (id: string, reason?: string) => Promise<boolean>;
  updateLeadStatus: (id: string, leadStatus: LeadStatus) => Promise<boolean>;
  addFollowUp: (
    listingId: string,
    entry: Omit<FollowUpEntry, "id" | "listingId" | "createdAt">
  ) => Promise<FollowUpEntry | null>;
  deleteListing: (id: string) => Promise<boolean>;
}

const ListingsContext = createContext<ListingsContextType | undefined>(undefined);

export function ListingsProvider({ children }: { children: ReactNode }) {
  const [listings, setListings] = useState<BusinessListing[]>([]);
  const [myListings, setMyListings] = useState<BusinessListing[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const pathname = usePathname();
  const isAdminRoute = Boolean(pathname?.startsWith("/admin"));
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [statusCounts, setStatusCounts] = useState({
    all: 0,
    approved: 0,
    pending: 0,
    rejected: 0,
  });
  const { user } = useAuth();
  const { showToast } = useToast();

  const recomputeCounts = (items: BusinessListing[]) => ({
    all: items.length,
    approved: items.filter((l) => l.status === "approved").length,
    pending: items.filter((l) => l.status === "pending").length,
    rejected: items.filter((l) => l.status === "rejected").length,
  });

  const fetchListings = useCallback(async (params: GetListingsParams = {}) => {
    setLoading(true);
    try {
      const res = await businessService.getListings(params);
      const list = Array.isArray(res?.listings) ? res.listings : [];
      setListings(list);
      setTotal(Number(res?.total ?? list.length));
      setTotalPages(Number(res?.totalPages ?? 1));
      setPage(Number(res?.page ?? 1));
      setStatusCounts(res?.statusCounts ?? recomputeCounts(list));
    } catch (err) {
      console.error(err);
      if (isAdminRoute) {
        showToast("Failed to load listings", "error");
      }
    } finally {
      setLoading(false);
    }
  }, [showToast, isAdminRoute]);

  const fetchMyListings = useCallback(async () => {
    if (!user?.id || !apiClient.hasAuthToken()) {
      setMyListings([]);
      return;
    }
    try {
      const res = await businessService.getMyListings(1, 50, user.id);
      setMyListings(Array.isArray(res?.listings) ? res.listings : []);
    } catch {
      setMyListings([]);
    }
  }, [user?.id]);

  const isDashboardRoute = Boolean(pathname?.startsWith("/dashboard"));

  useEffect(() => {
    if (isDashboardRoute) {
      fetchMyListings();
    }
  }, [isDashboardRoute, fetchMyListings]);

  const matchesId = (item: BusinessListing, id: string) =>
    String(item.id) === String(id) || item.slug === id;

  const createListing = async (data: Partial<BusinessListing>) => {
    const created = await businessService.createListing({
      createdById: user?.id,
      ...data,
    });
    setMyListings((prev) => [created, ...prev.filter((l) => String(l.id) !== String(created.id))]);
    if (isAdminRoute) {
      setListings((prev) => [created, ...prev.filter((l) => String(l.id) !== String(created.id))]);
    }
    showToast("Listing submitted successfully!");
    return created;
  };

  const updateListing = async (id: string, data: Partial<BusinessListing>) => {
    const updated = await businessService.updateListing(id, data);
    if (updated) {
      setMyListings((prev) => prev.map((l) => (matchesId(l, id) ? updated : l)));
      setListings((prev) => prev.map((l) => (matchesId(l, id) ? updated : l)));
    }
    showToast("Listing updated successfully!");
    return updated;
  };

  const updateStatus = async (id: string, status: ListingStatus, reason?: string) => {
    const ok = await businessService.updateListingStatus(id, status, reason);
    if (ok) {
      const now = new Date().toISOString();
      const applyUpdate = (l: BusinessListing) =>
        matchesId(l, id)
          ? { ...l, status, rejectionReason: status === "rejected" ? reason : undefined, updatedAt: now }
          : l;
      setListings((prev) => prev.map(applyUpdate));
      setMyListings((prev) => prev.map(applyUpdate));
    }
    return ok;
  };

  const approveListing = async (id: string) => {
    const ok = await updateStatus(id, "approved");
    if (ok) showToast("Listing approved and published live!");
    return ok;
  };

  const rejectListing = async (id: string, reason = "Incomplete or invalid information") => {
    const ok = await updateStatus(id, "rejected", reason);
    if (ok) showToast("Listing rejected.", "error");
    return ok;
  };

  const updateLeadStatus = async (id: string, leadStatus: LeadStatus) => {
    const ok = await businessService.updateLeadStatus(id, leadStatus);
    if (ok) {
      setListings((prev) => prev.map((l) => (matchesId(l, id) ? { ...l, leadStatus } : l)));
      showToast(`Lead status updated to ${leadStatus.toUpperCase()}`);
    }
    return ok;
  };

  const addFollowUp = async (
    listingId: string,
    entry: Omit<FollowUpEntry, "id" | "listingId" | "createdAt">
  ) => {
    const created = await businessService.addFollowUp(listingId, entry);
    if (created) {
      setListings((prev) =>
        prev.map((l) =>
          matchesId(l, listingId)
            ? {
                ...l,
                leadStatus: entry.leadStatus || l.leadStatus,
                followUps: [created, ...(l.followUps || [])],
                updatedAt: created.createdAt,
              }
            : l
        )
      );
      showToast("Follow-up note logged successfully!");
    }
    return created;
  };

  const deleteListing = async (id: string) => {
    const ok = await businessService.deleteListing(id);
    if (ok) {
      setListings((prev) => prev.filter((l) => !matchesId(l, id)));
      setMyListings((prev) => prev.filter((l) => !matchesId(l, id)));
      setTotal((prev) => Math.max(0, prev - 1));
      showToast("Listing deleted successfully!");
    }
    return ok;
  };

  return (
    <ListingsContext.Provider
      value={{
        listings,
        myListings,
        loading,
        total,
        totalPages,
        page,
        pendingCount: statusCounts?.pending ?? 0,
        statusCounts: statusCounts ?? { all: 0, approved: 0, pending: 0, rejected: 0 },
        fetchListings,
        fetchMyListings,
        createListing,
        updateListing,
        updateStatus,
        approveListing,
        rejectListing,
        updateLeadStatus,
        addFollowUp,
        deleteListing,
      }}
    >
      {children}
    </ListingsContext.Provider>
  );
}

export function useListings() {
  const context = useContext(ListingsContext);
  if (!context) {
    throw new Error("useListings must be used within ListingsProvider");
  }
  return context;
}

"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useAdminContext } from "@/components/admin/AdminContext";
import { AdminUserForm } from "@/components/admin/AdminUserForm";
import { apiClient } from "@/lib/http/apiClient";
import { User, UserRole } from "@/types";

export default function AdminUpdateUserPage() {
  const params = useParams();
  const id = String(params?.id || "");
  const { users } = useAdminContext();
  const contextMatch = users.find((u) => String(u.id) === id) || null;
  const [fetchedUser, setFetchedUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(!contextMatch);

  useEffect(() => {
    if (contextMatch) {
      setLoading(false);
      return;
    }
    if (!id) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    apiClient
      .get<any>(`/users/${id}`)
      .then((u) => {
        if (!active || !u) return;
        const mappedRole: UserRole = Array.isArray(u.roles)
          ? u.roles.includes("ADMIN")
            ? "admin"
            : u.roles.includes("MODERATOR")
              ? "editor"
              : u.roles.includes("BUSINESS_OWNER")
                ? "agent"
                : "user"
          : (u.role as UserRole) || "user";
        setFetchedUser({
          ...u,
          id: String(u.id),
          name: u.name || "",
          email: u.email || "",
          phone: u.phone || u.mobileNumber || "",
          role: mappedRole,
          status: u.status || (u.isActive === false ? "suspended" : "active"),
          permissions: Array.isArray(u.permissions) ? u.permissions : [],
          createdAt: u.createdAt || new Date().toISOString(),
        });
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, contextMatch]);

  if (loading && !contextMatch && !fetchedUser) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center text-xs text-gray-400">
        Loading user account...
      </div>
    );
  }

  return <AdminUserForm initialUser={contextMatch || fetchedUser} />;
}

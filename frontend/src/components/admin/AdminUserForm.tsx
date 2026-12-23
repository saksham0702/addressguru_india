"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  User as UserIcon,
  Mail,
  Lock,
  Phone,
  Shield,
  ShieldCheck,
  Eye,
  EyeOff,
  ArrowLeft,
} from "lucide-react";
import { User, UserRole } from "@/types";
import { useAdminContext } from "@/components/admin/AdminContext";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useToast } from "@/providers/ToastProvider";
import { catalogService } from "@/services/catalog.service";
import CountryCodePhoneInput from "@/components/common/CountryCodePhoneInput";
import {
  DEFAULT_COUNTRY_CODE,
  cleanAndFormatPhone,
  parseStoredPhone,
  validatePhoneDigits,
} from "@/utils/phone";

const AVAILABLE_MODULES = [
  { id: "business-listings", name: "Business Listings", category: "Listings" },
  { id: "jobs-listings", name: "Jobs Listings", category: "Listings" },
  { id: "marketplace-listings", name: "Marketplace Listings", category: "Listings" },
  { id: "property-listings", name: "Property Listings", category: "Listings" },
  { id: "leads", name: "Leads Management", category: "Customer Relations" },
  { id: "claims", name: "Claims Management", category: "Customer Relations" },
  { id: "reviews", name: "Reviews Management", category: "Customer Relations" },
  { id: "whatsapp-marketing", name: "WhatsApp Marketing", category: "Marketing" },
  { id: "users", name: "User Management", category: "Administration" },
  { id: "categories", name: "Categories & SEO", category: "Content" },
  { id: "cities", name: "Cities Management", category: "Content" },
  { id: "blogs", name: "Blogs & Categories", category: "Content" },
  { id: "plans", name: "Plans & Pricing", category: "Billing" },
  { id: "templates", name: "Message Templates", category: "Marketing" },
  { id: "business-configs", name: "Followup Configs", category: "Marketing" },
  { id: "website-audit", name: "Website SEO Audit", category: "Tools" },
  { id: "broken-link", name: "Broken Links", category: "Tools" },
  { id: "logs", name: "Audit Logs", category: "Administration" },
  { id: "features", name: "Platform Features", category: "Administration" },
];

const ROLES: { id: UserRole; label: string }[] = [
  { id: "admin", label: "Admin" },
  { id: "editor", label: "Editor" },
  { id: "agent", label: "Agent" },
  { id: "bde", label: "BDE" },
  { id: "user", label: "User" },
];

export function AdminUserForm({ initialUser }: { initialUser?: User | null }) {
  const router = useRouter();
  const { setUsers } = useAdminContext();
  const { cities } = useClassifieds();
  const { showToast } = useToast();
  const isEditMode = Boolean(initialUser);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [countryCode, setCountryCode] = useState(DEFAULT_COUNTRY_CODE);
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Delhi");
  const [role, setRole] = useState<UserRole>("editor");
  const [permissions, setPermissions] = useState<string[]>(["business-listings", "leads"]);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (initialUser) {
      setName(initialUser.name || "");
      setEmail(initialUser.email || "");
      const parsed = parseStoredPhone(initialUser.phone || "");
      setCountryCode(parsed.countryCode);
      setPhone(parsed.number);
      setCity(initialUser.city || "Delhi");
      setRole(initialUser.role || "user");
      setPermissions(
        initialUser.role === "admin"
          ? AVAILABLE_MODULES.map((m) => m.id)
          : initialUser.permissions || []
      );
    }
  }, [initialUser]);

  const togglePermission = (modId: string) => {
    setPermissions((prev) =>
      prev.includes(modId) ? prev.filter((x) => x !== modId) : [...prev, modId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!name.trim() || !email.trim()) {
      setError("Name and email are required.");
      return;
    }
    if (phone.trim()) {
      const phoneErr = validatePhoneDigits(phone, countryCode, "Mobile number");
      if (phoneErr) {
        setError(phoneErr);
        return;
      }
    }
    if (!isEditMode || password) {
      if (password.length < 6) {
        setError("Password must be at least 6 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    const finalPermissions = role === "admin" ? ["all"] : permissions;
    const formattedPhone = phone.trim() ? `${countryCode} ${phone.trim()}` : "";

    setSubmitting(true);
    try {
      if (isEditMode && initialUser) {
        const updated = await catalogService.updateUser(initialUser.id, {
          name: name.trim(),
          email: email.trim(),
          phone: formattedPhone || initialUser.phone,
          city: city.trim(),
          role,
          permissions: finalPermissions,
          ...(password ? { password } : {}),
        } as Partial<User> & { password?: string });

        setUsers((prev) =>
          prev.map((u) =>
            String(u.id) === String(initialUser.id)
              ? {
                  ...u,
                  ...(updated || {}),
                  id: String(updated?.id ?? initialUser.id),
                  name: name.trim(),
                  email: email.trim(),
                  phone: formattedPhone || u.phone,
                  city: city.trim(),
                  role,
                  permissions: finalPermissions,
                }
              : u
          )
        );
        showToast(`Updated account for ${name.trim()}`);
      } else {
        const created = await catalogService.createUser({
          name: name.trim(),
          email: email.trim(),
          phone: formattedPhone || `${countryCode} 9810000000`,
          city: city.trim(),
          role,
          permissions: finalPermissions,
          password,
        } as Partial<User> & { password?: string });

        const normalizedCreated: User = {
          ...created,
          id: String(created.id),
          name: created.name || name.trim(),
          email: created.email || email.trim(),
          phone: created.phone || formattedPhone || `${countryCode} 9810000000`,
          city: created.city || city.trim(),
          role: (created.role as UserRole) || role,
          status: created.status || "active",
          isOnline: false,
          listingsCount: created.listingsCount ?? 0,
          permissions: created.permissions || finalPermissions,
          registrationSource: "Admin Panel",
          createdAt: created.createdAt || new Date().toISOString(),
        };
        setUsers((prev) => [normalizedCreated, ...prev]);
        showToast(`Created user "${normalizedCreated.name}" (${role})`);
      }
      router.push("/admin/users");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to save user.";
      setError(msg);
      showToast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200 bg-slate-50 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/users"
            className="w-9 h-9 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-100"
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h1 className="text-base font-bold text-gray-900">
              {isEditMode ? `Update User — ${initialUser?.name}` : "Create Staff / Partner User"}
            </h1>
            <p className="text-xs text-gray-500">
              Assign AddressGuru India role &amp; granular module permissions
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-6 text-xs">
        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold">
            {error}
          </div>
        )}

        {/* Basic Info Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="font-bold text-gray-700 flex items-center gap-1.5 mb-1">
              <UserIcon size={13} /> Full Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Neha Kulkarni"
              className="w-full px-3 py-2 rounded-xl border border-gray-300 focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="font-bold text-gray-700 flex items-center gap-1.5 mb-1">
              <Mail size={13} /> Email Address *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="neha@addressguru.in"
              className="w-full px-3 py-2 rounded-xl border border-gray-300 focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="font-bold text-gray-700 flex items-center gap-1.5 mb-1">
              <Phone size={13} /> Mobile Number ({countryCode})
            </label>
            <CountryCodePhoneInput
              variant="admin"
              rounded="rounded-xl"
              countryCode={countryCode}
              setCountryCode={(nextCode) => {
                setCountryCode(nextCode);
                setPhone((prev) => cleanAndFormatPhone(prev, nextCode));
              }}
              value={phone}
              onValueChange={(digits) => setPhone(digits)}
            />
          </div>

          <div>
            <label className="font-bold text-gray-700 mb-1 block">Primary Hub City</label>
            {cities.length > 0 ? (
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white focus:outline-none focus:border-orange-500"
              >
                <option value="">Select City</option>
                {cities.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name} ({c.state})
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Mumbai / Delhi / Bengaluru"
                className="w-full px-3 py-2 rounded-xl border border-gray-300 focus:outline-none focus:border-orange-500"
              />
            )}
          </div>

          <div>
            <label className="font-bold text-gray-700 flex items-center gap-1.5 mb-1">
              <Lock size={13} /> {isEditMode ? "New Password (Optional)" : "Password *"}
            </label>
            <div className="relative">
              <input
                type={showPwd ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="w-full px-3 py-2 pr-9 rounded-xl border border-gray-300 focus:outline-none focus:border-orange-500"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 cursor-pointer"
              >
                {showPwd ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>

          <div>
            <label className="font-bold text-gray-700 flex items-center gap-1.5 mb-1">
              <Lock size={13} /> Confirm Password
            </label>
            <input
              type={showPwd ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat password"
              className="w-full px-3 py-2 rounded-xl border border-gray-300 focus:outline-none focus:border-orange-500"
            />
          </div>
        </div>

        {/* Role Selector */}
        <div>
          <label className="font-bold text-gray-700 flex items-center gap-1.5 mb-2">
            <Shield size={13} className="text-orange-500" /> Select User Role *
          </label>
          <div className="flex flex-wrap gap-2">
            {ROLES.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRole(r.id)}
                className={`px-4 py-2 rounded-xl font-bold border transition cursor-pointer ${
                  role === r.id
                    ? "bg-orange-500 border-orange-500 text-white shadow-xs"
                    : "bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {/* Granular Module Permissions Matrix (AE createuser.js) */}
        <div className="border border-gray-200 rounded-2xl p-4 bg-slate-50/70 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck size={16} className="text-emerald-600" />
              <span className="font-bold text-gray-900">
                Module Permissions Matrix ({role === "admin" ? "Full Access" : `${permissions.length} selected`})
              </span>
            </div>
            {role !== "admin" && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPermissions(AVAILABLE_MODULES.map((m) => m.id))}
                  className="px-2.5 py-1 rounded bg-white border border-gray-300 font-semibold text-gray-700 hover:bg-gray-100 cursor-pointer"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() => setPermissions([])}
                  className="px-2.5 py-1 rounded bg-white border border-gray-300 font-semibold text-gray-500 hover:bg-gray-100 cursor-pointer"
                >
                  Clear All
                </button>
              </div>
            )}
          </div>

          {role === "admin" ? (
            <p className="text-emerald-700 font-semibold bg-emerald-50 border border-emerald-200 rounded-xl p-3">
              Admin role automatically grants Full Access (&quot;all&quot;) across every portal section.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {AVAILABLE_MODULES.map((mod) => {
                const checked = permissions.includes(mod.id);
                return (
                  <label
                    key={mod.id}
                    className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition ${
                      checked
                        ? "bg-orange-50 border-orange-300 text-orange-950 font-semibold"
                        : "bg-white border-gray-200 text-gray-600 hover:border-gray-300"
                    }`}
                  >
                    <div>
                      <p>{mod.name}</p>
                      <p className="text-[10px] text-gray-400 font-normal">{mod.category}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePermission(mod.id)}
                      className="accent-orange-500 w-3.5 h-3.5"
                    />
                  </label>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2.5 pt-2 border-t border-gray-100">
          <Link
            href="/admin/users"
            className="px-4 py-2 rounded-xl border border-gray-300 text-gray-700 font-semibold hover:bg-gray-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold shadow-xs cursor-pointer disabled:opacity-60"
          >
            {submitting
              ? "Saving..."
              : isEditMode
                ? "Update User Account"
                : "Create User Account"}
          </button>
        </div>
      </form>
    </div>
  );
}

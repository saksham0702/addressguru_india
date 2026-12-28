"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/providers/AuthProvider";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useToast } from "@/providers/ToastProvider";
import { apiClient } from "@/lib/http/apiClient";
import { InputWithTitle, SelectField, PhoneInputField } from "@/components/common/FormInputs";
import { Lock, Save } from "lucide-react";

export default function DashboardProfilePage() {
  const { user, updateProfile } = useAuth();
  const { cities } = useClassifieds();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [countryCode, setCountryCode] = useState("+91");
  const [city, setCity] = useState(user?.city || "Delhi");
  const [bio, setBio] = useState(user?.bio || "");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwSaving, setPwSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setEmail(user.email || "");
      setPhone(user.phone || "");
      setCity(user.city || "Delhi");
      setBio(user.bio || "");
    }
  }, [user]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({ name, email, phone, city, bio });
    showToast("Partner profile updated successfully!");
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast("New password must be at least 6 characters.", "error");
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast("New password and confirmation do not match.", "error");
      return;
    }
    setPwSaving(true);
    try {
      await apiClient.post("/auth/change-password", {
        currentPassword: currentPassword || undefined,
        newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      showToast("Password updated! You can now log in directly with your email and new password.");
    } catch (err: any) {
      showToast(err?.message || "Failed to update password", "error");
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-black text-slate-900">My Account Profile</h1>
        <p className="text-xs text-slate-500 mt-1">
          Update your contact details used across AddressGuru India business owner notifications.
        </p>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-2xs">
        <InputWithTitle
          title="Full Name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <InputWithTitle
          title="Email Address"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <PhoneInputField
          title="Primary Mobile"
          countryCode={countryCode}
          onCountryCodeChange={setCountryCode}
          value={phone}
          onChange={setPhone}
          required
        />
        <SelectField
          title="Primary City"
          value={city}
          onChange={setCity}
          options={cities.slice(0, 200).map((c) => ({ label: c.name, value: c.name }))}
        />
        <InputWithTitle
          title="About / Bio"
          isTextarea
          placeholder="Brief profile note..."
          value={bio}
          onChange={(e) => setBio(e.target.value)}
        />

        <button
          type="submit"
          className="px-6 py-2.5 bg-[#FF6E04] hover:bg-[#ea580c] text-white text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer"
        >
          <Save size={14} /> Save Changes
        </button>
      </form>

      <form onSubmit={handlePasswordChange} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-2xs">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Lock size={16} className="text-[#FF6E04]" /> Set or Change Password
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            If your account was created with Google and has no password yet, leave Current Password blank to set your first password.
          </p>
        </div>

        <InputWithTitle
          title="Current Password"
          type="password"
          placeholder="Leave blank if setting for the first time"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
        />
        <InputWithTitle
          title="New Password"
          type="password"
          required
          placeholder="Minimum 6 characters"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />
        <InputWithTitle
          title="Confirm New Password"
          type="password"
          required
          placeholder="Re-enter new password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />

        <button
          type="submit"
          disabled={pwSaving}
          className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer"
        >
          <Lock size={14} /> {pwSaving ? "Saving..." : "Update Password"}
        </button>
      </form>
    </div>
  );
}

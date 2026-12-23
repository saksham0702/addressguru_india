"use client";

import React, { useState } from "react";
import { useAuth } from "@/providers/AuthProvider";
import { useToast } from "@/providers/ToastProvider";
import { InputWithTitle } from "@/components/common/FormInputs";
import { ShieldCheck, Save } from "lucide-react";

export default function AdminProfilePage() {
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name || "Super Admin");
  const [email, setEmail] = useState(user?.email || "admin@addressguru.in");
  const [city, setCity] = useState(user?.city || "Dehradun");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({ name, email, city });
    showToast("Administrator profile updated!");
  };

  return (
    <div className="max-w-xl space-y-5">
      <div>
        <h1 className="text-xl font-black text-slate-900">Administrator Profile</h1>
        <p className="text-xs text-slate-500 mt-0.5">Manage super-admin identity and city scope.</p>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-2xs">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
          <div className="w-12 h-12 rounded-full bg-slate-900 text-white flex items-center justify-center font-black text-lg">
            {(name || "A").charAt(0)}
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">{name}</p>
            <p className="text-xs text-[#FF6E04] font-semibold flex items-center gap-1 uppercase">
              <ShieldCheck size={13} /> Role: {user?.role || "admin"}
            </p>
          </div>
        </div>

        <InputWithTitle
          title="Display Name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <InputWithTitle
          title="Admin Email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <InputWithTitle
          title="Home Operation Hub"
          value={city}
          onChange={(e) => setCity(e.target.value)}
        />

        <button
          type="submit"
          className="px-6 py-2.5 bg-[#FF6E04] hover:bg-[#ea580c] text-white text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer"
        >
          <Save size={14} /> Update Profile
        </button>
      </form>
    </div>
  );
}

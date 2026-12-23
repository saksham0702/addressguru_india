"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/providers/AuthProvider";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useToast } from "@/providers/ToastProvider";
import { InputWithTitle, SelectField, PhoneInputField } from "@/components/common/FormInputs";
import { Save } from "lucide-react";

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

  return (
    <div className="max-w-2xl space-y-5">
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
          options={cities.map((c) => ({ label: c.name, value: c.name }))}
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
    </div>
  );
}

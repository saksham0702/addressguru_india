"use client";

import React, { useEffect, useState } from "react";
import { X, Copy, Check, ShieldCheck, Flag } from "lucide-react";
import { InputWithTitle, PhoneInputField } from "./FormInputs";

export function Modal({
  isOpen,
  onClose,
  title,
  children,
  maxWidth = "max-w-md",
}: {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidth} bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden animate-slide-up`}
        onClick={(e) => e.stopPropagation()}
      >
        {title && (
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">{title}</h3>
            <button
              type="button"
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title = "Are you sure?",
  message = "This action cannot be undone.",
  confirmText = "Confirm",
  confirmColor,
  danger = true,
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  message?: string;
  confirmText?: string;
  confirmColor?: string;
  danger?: boolean;
}) {
  const btnClass =
    confirmColor ||
    (danger ? "bg-red-600 hover:bg-red-700" : "bg-[#ff6e04] hover:bg-[#ea580c]");

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      <p className="text-xs text-slate-600 mb-6 leading-relaxed">{message}</p>
      <div className="flex items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg border border-slate-200"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className={`px-4 py-2 text-xs font-semibold text-white rounded-lg transition-colors ${btnClass}`}
        >
          {confirmText}
        </button>
      </div>
    </Modal>
  );
}

export function EnquiryModal({
  isOpen,
  onClose,
  listingTitle,
  onSubmit,
}: {
  isOpen: boolean;
  onClose: () => void;
  listingTitle: string;
  onSubmit: (data: { name: string; email: string; phone: string; message: string }) => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState(
    "I am interested in your services. Please share more details and pricing."
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ name, email, phone: `${countryCode} ${phone}`, message });
    setName("");
    setEmail("");
    setPhone("");
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Send Enquiry to ${listingTitle}`} maxWidth="max-w-lg">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <InputWithTitle
          title="Your Full Name"
          placeholder="e.g. Rahul Sharma"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <InputWithTitle
          title="Email Address"
          placeholder="e.g. rahul@example.com"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <PhoneInputField
          title="Phone / WhatsApp Number"
          required
          countryCode={countryCode}
          onCountryCodeChange={setCountryCode}
          value={phone}
          onChange={(val) => setPhone(val)}
        />
        <InputWithTitle
          title="Message / Requirement"
          isTextarea
          placeholder="Describe your requirements..."
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg border border-slate-200"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 text-xs font-bold text-white bg-[#ff6e04] hover:bg-[#ea580c] rounded-lg shadow-sm transition-colors"
          >
            Submit Enquiry
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function ClaimModal({
  isOpen,
  onClose,
  listingTitle,
  onSubmit,
}: {
  isOpen: boolean;
  onClose: () => void;
  listingTitle: string;
  onSubmit: (data: { name: string; email: string; phone: string; reason: string }) => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [phone, setPhone] = useState("");
  const [reason, setReason] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ name, email, phone: `${countryCode} ${phone}`, reason });
    setName("");
    setEmail("");
    setPhone("");
    setReason("");
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Claim Ownership: ${listingTitle}`} maxWidth="max-w-lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-800">
          <ShieldCheck className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <p>Verify ownership to unlock edit controls, analytics dashboard, and direct lead responses.</p>
        </div>
        <InputWithTitle
          title="Owner / Authorized Manager Name"
          required
          placeholder="e.g. Rajesh Kumar"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <InputWithTitle
          title="Official Business Email"
          type="email"
          required
          placeholder="e.g. founder@company.in"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <PhoneInputField
          title="Registered Contact Phone"
          required
          countryCode={countryCode}
          onCountryCodeChange={setCountryCode}
          value={phone}
          onChange={(val) => setPhone(val)}
        />
        <InputWithTitle
          title="Ownership Verification Note"
          isTextarea
          required
          placeholder="Provide GST / Shop Act / website domain ownership details..."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg border border-slate-200">
            Cancel
          </button>
          <button type="submit" className="px-5 py-2 text-xs font-bold text-white bg-[#ff6e04] hover:bg-[#ea580c] rounded-lg">
            Submit Claim Request
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function ReportModal({
  isOpen,
  onClose,
  listingTitle,
  onSubmit,
}: {
  isOpen: boolean;
  onClose: () => void;
  listingTitle: string;
  onSubmit: (reason: string) => void;
}) {
  const [selectedReason, setSelectedReason] = useState("Incorrect phone number or address");
  const [details, setDetails] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(details ? `${selectedReason}: ${details}` : selectedReason);
    setDetails("");
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Report Issue: ${listingTitle}`}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-2 text-xs text-red-600 bg-red-50 p-2.5 rounded-lg border border-red-100">
          <Flag className="w-4 h-4 flex-shrink-0" />
          <span>Help us keep AddressGuru India verified and spam-free.</span>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Issue Type</label>
          <select
            value={selectedReason}
            onChange={(e) => setSelectedReason(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-[#ff6e04]"
          >
            <option>Incorrect phone number or address</option>
            <option>Business permanently closed</option>
            <option>Duplicate or spam listing</option>
            <option>Fraudulent / Misleading information</option>
          </select>
        </div>
        <InputWithTitle
          title="Additional Comments"
          isTextarea
          placeholder="Tell us more details..."
          value={details}
          onChange={(e) => setDetails(e.target.value)}
        />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg border border-slate-200">
            Cancel
          </button>
          <button type="submit" className="px-5 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg">
            Submit Report
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function ShareModal({
  isOpen,
  onClose,
  title,
  url,
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  url?: string;
}) {
  const [copied, setCopied] = useState(false);
  const shareUrl = url || (typeof window !== "undefined" ? window.location.href : "");

  const handleCopy = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Share: ${title}`}>
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <input
            type="text"
            readOnly
            value={shareUrl}
            className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-600"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="px-3.5 py-2 bg-[#ff6e04] hover:bg-[#ea580c] text-white text-xs font-bold rounded-lg flex items-center gap-1"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`Check out ${title} on AddressGuru India: ${shareUrl}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold text-center"
          >
            Share on WhatsApp
          </a>
          <a
            href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="py-2 rounded-lg bg-[#0A66C2] hover:bg-blue-800 text-white text-xs font-bold text-center"
          >
            Share on LinkedIn
          </a>
        </div>
      </div>
    </Modal>
  );
}

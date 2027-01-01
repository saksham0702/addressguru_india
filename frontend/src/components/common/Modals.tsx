"use client";

import React, { useEffect, useState } from "react";
import { X, Copy, Check, ShieldCheck, Flag, Upload, FileText } from "lucide-react";
import { InputWithTitle, PhoneInputField } from "./FormInputs";
import { validatePhoneDigits } from "@/utils/phone";
import { catalogService } from "@/services/catalog.service";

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
  onSubmit: (data: { name: string; email: string; phone: string; countryCode?: string; message: string }) => void | Promise<void>;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState(
    "I am interested in your services. Please share more details and pricing."
  );
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!name.trim()) return setError("Please enter your full name.");
    if (!email.trim()) return setError("Please enter a valid email address.");
    const phoneErr = validatePhoneDigits(phone, countryCode, "Phone number");
    if (phoneErr) return setError(phoneErr);

    setSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        email: email.trim(),
        countryCode,
        phone: `${countryCode} ${phone.replace(/\D/g, "")}`,
        message: message.trim(),
      });
      setName("");
      setEmail("");
      setPhone("");
      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to send enquiry.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Send Enquiry to ${listingTitle}`} maxWidth="max-w-lg">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && (
          <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}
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
            disabled={submitting}
            className="px-5 py-2 text-xs font-bold text-white bg-[#ff6e04] hover:bg-[#ea580c] disabled:opacity-60 rounded-lg shadow-sm transition-colors"
          >
            {submitting ? "Sending..." : "Submit Enquiry"}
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
  onRequireLogin,
}: {
  isOpen: boolean;
  onClose: () => void;
  listingTitle: string;
  onSubmit: (data: {
    name: string;
    email: string;
    countryCode: string;
    phone: string;
    reason: string;
    idProofImage: string;
  }) => void | Promise<void>;
  onRequireLogin?: () => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [phone, setPhone] = useState("");
  const [reason, setReason] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError("ID proof document must be 5 MB or smaller (JPG, PNG, WEBP, or PDF).");
      return;
    }
    setError("");
    setProofFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!name.trim()) return setError("Please enter your full name.");
    if (!email.trim()) return setError("Please enter a valid email address.");
    const phoneErr = validatePhoneDigits(phone, countryCode, "Phone number");
    if (phoneErr) return setError(phoneErr);
    if (!reason.trim() || reason.trim().length < 5) {
      return setError("Please explain your ownership relationship with this listing.");
    }
    if (!proofFile) {
      return setError("Please upload an ID or business ownership proof document (JPG, PNG, WEBP, or PDF).");
    }
    if (!agreeTerms) {
      return setError("Please confirm the ownership declaration checkbox.");
    }

    setSubmitting(true);
    try {
      const uploaded = await catalogService.uploadClaimProof(proofFile);
      await onSubmit({
        name: name.trim(),
        email: email.trim(),
        countryCode,
        phone: `${countryCode} ${phone.replace(/\D/g, "")}`,
        reason: reason.trim(),
        idProofImage: uploaded.key || uploaded.url,
      });
      setName("");
      setEmail("");
      setPhone("");
      setReason("");
      setProofFile(null);
      onClose();
    } catch (err: any) {
      const msg = String(err?.message || "Failed to submit claim.");
      if (err?.status === 401 || /log in|register/i.test(msg)) {
        setError("Please log in or register first to submit a claim.");
        if (onRequireLogin) {
          onClose();
          onRequireLogin();
        }
      } else {
        setError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Claim Ownership: ${listingTitle}`} maxWidth="max-w-lg">
      <form onSubmit={handleSubmit} className="space-y-3.5 max-h-[80vh] overflow-y-auto pr-1">
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
          <ShieldCheck className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">2-Step Ownership Verification</p>
            <p className="text-[11px] text-amber-800 mt-0.5">
              Submit proof below. Our team reviews every claim and verifies ownership via the email or phone number registered on this listing before transferring access.
            </p>
          </div>
        </div>
        {error && (
          <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}
        <InputWithTitle
          title="Owner / Authorized Manager Name"
          required
          placeholder="e.g. Rajesh Kumar"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <InputWithTitle
          title="Official Account / Business Email"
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
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            ID / Business Proof Document <span className="text-red-500">*</span>
          </label>
          <label className="flex items-center justify-center gap-2 w-full px-3 py-3 border-2 border-dashed border-slate-300 hover:border-[#ff6e04] rounded-xl cursor-pointer bg-slate-50 transition-colors">
            {proofFile ? (
              <div className="flex items-center gap-2 text-xs text-emerald-700 font-semibold">
                <FileText className="w-4 h-4" />
                <span className="truncate max-w-[260px]">{proofFile.name}</span>
                <span className="text-[10px] text-slate-500">({Math.ceil(proofFile.size / 1024)} KB)</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <Upload className="w-4 h-4 text-[#ff6e04]" />
                <span>Upload GST / Visiting Card / Govt ID (JPG, PNG, WEBP, PDF — max 5MB)</span>
              </div>
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              className="hidden"
              onChange={handleFileChange}
            />
          </label>
        </div>
        <InputWithTitle
          title="Ownership Verification Note"
          isTextarea
          required
          placeholder="Provide GST / Shop Act / website domain ownership details..."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <label className="flex items-start gap-2 text-[11px] text-slate-600 cursor-pointer">
          <input
            type="checkbox"
            checked={agreeTerms}
            onChange={(e) => setAgreeTerms(e.target.checked)}
            className="mt-0.5 rounded border-slate-300 accent-[#ff6e04]"
          />
          <span>
            I confirm that I am the authorized owner or representative of this listing and the uploaded proof is genuine.
          </span>
        </label>
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg border border-slate-200">
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 text-xs font-bold text-white bg-[#ff6e04] hover:bg-[#ea580c] disabled:opacity-60 rounded-lg"
          >
            {submitting ? "Uploading & Submitting..." : "Submit Claim Request"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

const DEFAULT_REPORT_REASONS = [
  "Illegal/Fraudulent",
  "Spam Ad",
  "Duplicate Ad",
  "Ad is in the wrong category",
  "Against Posting Rules",
  "Adult Content",
  "Other",
];

export function ReportModal({
  isOpen,
  onClose,
  listingTitle,
  onSubmit,
}: {
  isOpen: boolean;
  onClose: () => void;
  listingTitle: string;
  onSubmit: (payload: { reason: string; description: string; email?: string }) => void | Promise<void>;
}) {
  const [reasons, setReasons] = useState<string[]>(DEFAULT_REPORT_REASONS);
  const [selectedReason, setSelectedReason] = useState(DEFAULT_REPORT_REASONS[0]);
  const [details, setDetails] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    catalogService
      .getReportReasons()
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) {
          setReasons(list);
          setSelectedReason((prev) => (list.includes(prev) ? prev : list[0]));
        }
      })
      .catch(() => {});
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!selectedReason) return setError("Please choose a reason.");
    if (selectedReason === "Other" && !details.trim()) {
      return setError("Please describe the issue when selecting Other.");
    }
    setSubmitting(true);
    try {
      await onSubmit({
        reason: selectedReason,
        description: details.trim(),
        ...(email.trim() ? { email: email.trim() } : {}),
      });
      setDetails("");
      setEmail("");
      onClose();
    } catch (err: any) {
      setError(err?.message || "Could not submit report.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Report Issue: ${listingTitle}`}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-2 text-xs text-red-600 bg-red-50 p-2.5 rounded-lg border border-red-100">
          <Flag className="w-4 h-4 flex-shrink-0" />
          <span>Help us keep AddressGuru India verified and spam-free. All reports are reviewed by admin.</span>
        </div>
        {error && (
          <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Reason for Report</label>
          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            {reasons.map((r) => (
              <label key={r} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="radio"
                  name="reportReason"
                  value={r}
                  checked={selectedReason === r}
                  onChange={() => setSelectedReason(r)}
                  className="accent-red-600"
                />
                <span>{r}</span>
              </label>
            ))}
          </div>
        </div>
        <InputWithTitle
          title={selectedReason === "Other" ? "Describe the Issue *" : "Additional Details (Optional)"}
          isTextarea
          placeholder="Tell us more details..."
          value={details}
          onChange={(e) => setDetails(e.target.value)}
        />
        <InputWithTitle
          title="Your Email (Optional)"
          type="email"
          placeholder="For follow-up if needed"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg border border-slate-200">
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 disabled:opacity-60 rounded-lg"
          >
            {submitting ? "Submitting..." : "Submit Report"}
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

"use client";

import React, { useState } from "react";
import { User, Mail, CheckCircle2, Phone } from "lucide-react";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import CountryCodePhoneInput from "@/components/common/CountryCodePhoneInput";
import { DEFAULT_COUNTRY_CODE, validatePhoneDigits } from "@/utils/phone";
import { useToast } from "@/providers/ToastProvider";
import { catalogService } from "@/services/catalog.service";

function QueryCard({
  img,
  title,
  value,
  subText,
}: {
  img: string;
  title: string;
  value: string;
  subText: string;
}) {
  return (
    <div className="h-32 w-full sm:w-64 border border-dashed relative border-orange-500 rounded-lg text-xs flex flex-col justify-center items-center px-4 text-center bg-white">
      <span className="absolute -top-4 left-4 bg-white px-1">
        <img src={`/assets/contact/${img}.svg`} alt={title} className="h-7 w-7 object-contain" />
      </span>
      <div className="flex flex-col gap-1 font-medium text-gray-700">
        <p>{title}</p>
        <b className="text-sm text-gray-900">{value}</b>
        <p className="text-[11px] text-gray-500">{subText}</p>
      </div>
    </div>
  );
}

export default function ContactUsPage() {
  const { showToast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [countryCode, setCountryCode] = useState(DEFAULT_COUNTRY_CODE);
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const phoneErr = validatePhoneDigits(phone, countryCode, "Mobile number");
    if (!name.trim() || !email.trim() || !message.trim()) {
      showToast("Please complete all required fields.", "error");
      return;
    }
    if (phoneErr) {
      showToast(phoneErr, "error");
      return;
    }
    await catalogService.submitContact({
      name,
      email,
      countryCode,
      mobileNumber: phone,
      subject: "Website Inquiry",
      message,
    });
    setSubmitted(true);
    showToast("Thank you! Your message has been sent.");
  };

  return (
    <div className="bg-[#F8F7F7] min-h-screen pb-14">
      <div className="xl:w-[80%] w-full mx-auto bg-white md:px-10 px-4 py-6 shadow-2xs space-y-8">
        <Breadcrumbs items={[{ label: "Contact Us" }]} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
          {/* Left Visual & Query Cards matching AE ContactUs */}
          <div className="space-y-8">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
                Contact <span className="text-[#FF6E04]">AddressGuru India</span>
              </h1>
              <p className="text-xs md:text-sm text-gray-600 mt-1.5 leading-relaxed">
                Have questions about listing verification, Golden Trusted plans, bulk enterprise onboarding, or ownership claims? Reach our India support desk directly.
              </p>
            </div>

            <div className="flex justify-center">
              <img
                src="/assets/contact/main-img.png"
                alt="Contact AddressGuru India"
                className="max-h-64 w-auto object-contain"
              />
            </div>

            <div className="flex flex-wrap gap-5 pt-2">
              <QueryCard
                img="message"
                title="For General & Sales Queries"
                value="contact@addressguru.in"
                subText="Helpline: +91 9389775269"
              />
              <QueryCard
                img="map"
                title="Headquarters (India)"
                value="Dehradun, Uttarakhand"
                subText="29 Tagore Villa, Connaught Place, 248001"
              />
            </div>
          </div>

          {/* Right Form matching AE ContactUs/Form.js */}
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm relative">
            <h2 className="font-semibold text-lg text-gray-900 mb-1">
              We <strong className="text-[#FF6E04]">love</strong> to hear from you!
            </h2>
            <p className="text-xs text-gray-600 mb-5">
              Whether you have a question, feedback, or need support, reach out and our team will respond promptly.
            </p>

            {submitted ? (
              <div className="py-12 text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <h3 className="text-lg font-bold text-gray-900">Message Sent Successfully!</h3>
                <p className="text-xs text-gray-600">
                  Our support desk will respond to {email} within 24 hours.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setName("");
                    setEmail("");
                    setPhone("");
                    setMessage("");
                  }}
                  className="px-5 py-2 rounded-lg bg-[#FF6E04] text-white text-xs font-bold cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 text-sm text-[#323232]">
                <div className="flex items-center border border-[#E0E3E5] rounded-lg px-3 py-2.5 bg-white focus-within:border-[#FF6E04]">
                  <User className="w-4 h-4 text-gray-400 mr-2.5 shrink-0" />
                  <input
                    type="text"
                    placeholder="Full Name *"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full outline-none text-sm bg-transparent"
                  />
                </div>

                <div className="flex items-center border border-[#E0E3E5] rounded-lg px-3 py-2.5 bg-white focus-within:border-[#FF6E04]">
                  <Mail className="w-4 h-4 text-gray-400 mr-2.5 shrink-0" />
                  <input
                    type="email"
                    placeholder="Email Address *"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full outline-none text-sm bg-transparent"
                  />
                </div>

                <CountryCodePhoneInput
                  countryCode={countryCode}
                  setCountryCode={setCountryCode}
                  value={phone}
                  onValueChange={setPhone}
                  placeholder="Mobile Number *"
                />

                <textarea
                  rows={4}
                  placeholder="Type Your Message... *"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3 py-2.5 border rounded-lg text-sm border-[#E0E3E5] bg-white resize-none outline-none focus:border-[#FF6E04]"
                />

                <button
                  type="submit"
                  className="w-full bg-[#FF6E04] hover:bg-orange-600 rounded-md cursor-pointer text-white font-semibold py-2.5 transition"
                >
                  Submit
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

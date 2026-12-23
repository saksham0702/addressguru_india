"use client";

import React, { useState, useRef } from "react";
import { Clock, ChevronDown, X } from "lucide-react";
import { WorkingDayHours } from "@/types";

const ORDERED_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

function formatHourDisplay(time?: string) {
  if (!time) return "";
  const trimmed = time.trim();
  if (/am|pm/i.test(trimmed)) return trimmed;
  const [hours, minutes = "00"] = trimmed.split(":");
  const hr = parseInt(hours, 10);
  if (Number.isNaN(hr)) return trimmed;
  const ampm = hr >= 12 ? "PM" : "AM";
  const displayHr = hr % 12 || 12;
  return `${displayHr}:${minutes} ${ampm}`;
}

function parseMinutes(time?: string): number | null {
  if (!time || typeof time !== "string" || !time.includes(":")) return null;
  const [h, m] = time.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

function getLiveHoursStatus(todayData?: WorkingDayHours, now = new Date()) {
  const isMarkedOpen = todayData?.is_open === "1" || todayData?.is_open === true;
  if (!isMarkedOpen) {
    return {
      isOpenNow: false,
      label: "Closed Today",
      timingText: "",
      tone: "text-red-500",
      timingTone: "text-gray-500",
    };
  }

  const is24 =
    Boolean(todayData?.is24Hours) ||
    Boolean((todayData as any)?.is_24_hours) ||
    (todayData?.open_time === "00:00" &&
      (todayData?.close_time === "23:59" || todayData?.close_time === "00:00"));

  if (is24) {
    return {
      isOpenNow: true,
      label: "Open 24 Hours",
      timingText: "",
      tone: "text-green-700",
      timingTone: "text-gray-600",
    };
  }

  const openMin = parseMinutes(todayData?.open_time);
  const closeMin = parseMinutes(todayData?.close_time);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const formattedOpen = formatHourDisplay(todayData?.open_time);
  const formattedClose = formatHourDisplay(todayData?.close_time);

  if (openMin === null || closeMin === null) {
    return {
      isOpenNow: true,
      label: "Open Now",
      timingText:
        formattedOpen && formattedClose ? `${formattedOpen} – ${formattedClose}` : "",
      tone: "text-green-700",
      timingTone: "text-gray-600",
    };
  }

  const isOvernight = closeMin <= openMin;
  const isCurrentlyOpen = isOvernight
    ? nowMin >= openMin || nowMin < closeMin
    : nowMin >= openMin && nowMin < closeMin;

  if (isCurrentlyOpen) {
    const minutesUntilClose = isOvernight
      ? nowMin >= openMin
        ? 1440 - nowMin + closeMin
        : closeMin - nowMin
      : closeMin - nowMin;
    const isClosingSoon = minutesUntilClose > 0 && minutesUntilClose <= 60;

    return {
      isOpenNow: true,
      label: "Open Now",
      timingText: isClosingSoon
        ? `Closes ${formattedClose}`
        : `till ${formattedClose}`,
      tone: "text-green-700",
      timingTone: isClosingSoon ? "text-amber-600" : "text-gray-600",
    };
  }

  const minutesUntilOpen =
    nowMin < openMin ? openMin - nowMin : 1440 - nowMin + openMin;
  const isOpeningSoon = nowMin < openMin && minutesUntilOpen <= 60;

  if (isOpeningSoon) {
    return {
      isOpenNow: false,
      label: "Opening Soon",
      timingText: `at ${formattedOpen}`,
      tone: "text-orange-500",
      timingTone: "text-gray-600",
    };
  }

  return {
    isOpenNow: false,
    label: "Closed",
    timingText:
      nowMin < openMin
        ? `Opens ${formattedOpen}`
        : `${formattedOpen} – ${formattedClose}`,
    tone: "text-red-500",
    timingTone: "text-gray-500",
  };
}

export function BusinessHours({
  openingHours,
  mobile = false,
}: {
  openingHours?: Record<string, WorkingDayHours>;
  mobile?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  if (!openingHours || Object.keys(openingHours).length === 0) return null;

  const today = new Date()
    .toLocaleDateString("en-US", { weekday: "long" })
    .toLowerCase();

  const hoursMap: Record<string, WorkingDayHours> = {};
  Object.keys(openingHours).forEach((k) => {
    hoursMap[k.toLowerCase()] = openingHours[k];
  });

  const todayData = hoursMap[today];
  const liveStatus = getLiveHoursStatus(todayData, new Date());

  const formattedHours = ORDERED_DAYS.map((day) => {
    const entry = hoursMap[day.toLowerCase()];
    const openFlag = entry?.is_open === "1" || entry?.is_open === true;
    return {
      day,
      is_open: openFlag,
      open_time: entry?.open_time || "",
      close_time: entry?.close_time || "",
    };
  });

  const handleMouseEnter = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setIsOpen(true);
  };

  const handleMouseLeave = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setIsOpen(false), 200);
  };

  const HoursList = () => (
    <div className="space-y-1">
      {formattedHours.map(({ day, is_open, open_time, close_time }) => {
        const isToday = day.toLowerCase() === today;
        return (
          <div
            key={day}
            className={`flex items-center justify-between py-1 px-1.5 rounded text-xs transition-colors ${
              isToday ? "bg-green-50/60 font-semibold" : "font-normal hover:bg-gray-50"
            }`}
          >
            <span className="flex items-center gap-1.5 min-w-[95px]">
              {isToday ? (
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-green-600 shrink-0" />
              ) : (
                <span className="inline-block w-1.5 h-1.5 shrink-0" />
              )}
              <span
                className={
                  isToday
                    ? is_open
                      ? "text-green-700 font-semibold"
                      : "text-red-500 font-semibold"
                    : "text-black font-medium"
                }
              >
                {day}
              </span>
            </span>
            <span
              className={
                isToday && is_open
                  ? "text-green-700 font-semibold"
                  : !is_open
                    ? "text-red-500 font-semibold"
                    : "text-black font-medium"
              }
            >
              {is_open && open_time && close_time
                ? `${formatHourDisplay(open_time)} – ${formatHourDisplay(close_time)}`
                : is_open
                  ? "Open 24 Hours"
                  : "Closed"}
            </span>
          </div>
        );
      })}
    </div>
  );

  if (mobile) {
    return (
      <div className="w-full">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="flex items-center justify-between gap-2 text-sm w-full text-left cursor-pointer py-0.5"
        >
          <span className="inline-flex items-center gap-1.5 font-medium text-gray-800 min-w-0">
            <Clock className="w-4 h-4 text-gray-700 shrink-0" />
            <span>Business Hours</span>
          </span>
          <span className="inline-flex items-center gap-1.5 shrink-0 min-w-0">
            <span className={`text-sm font-semibold whitespace-nowrap ${liveStatus.tone}`}>
              {liveStatus.label}
            </span>
            {liveStatus.timingText && (
              <span className={`text-xs font-medium whitespace-nowrap ${liveStatus.timingTone}`}>
                · {liveStatus.timingText}
              </span>
            )}
            <ChevronDown className="w-4 h-4 text-gray-500 shrink-0" />
          </span>
        </button>

        {isOpen && (
          <div className="fixed inset-0 bg-black/40 z-40" onClick={() => setIsOpen(false)} />
        )}

        <div
          className={`fixed left-0 bottom-0 z-50 w-full max-h-[55vh] bg-white rounded-t-3xl shadow-2xl transition-transform duration-300 ${
            isOpen ? "translate-y-0" : "translate-y-full"
          }`}
        >
          <div className="w-12 h-1.5 bg-gray-300 rounded-full mx-auto mt-3 mb-4" />
          <div className="px-5 pb-3 flex justify-between items-center border-b">
            <span className="font-semibold text-base">Business Hours</span>
            <button type="button" onClick={() => setIsOpen(false)} aria-label="Close">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="overflow-y-auto px-4 py-3">
            <HoursList />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative w-full"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div className="flex items-center gap-1.5 text-sm cursor-pointer rounded py-0.5 w-full text-left select-none min-w-0">
        <Clock className="w-4 h-4 text-black shrink-0" />
        <span className="font-semibold text-[14px] text-black shrink-0">Business Hours:</span>
        <span className={`text-[14px] font-semibold whitespace-nowrap shrink-0 ${liveStatus.tone}`}>
          {liveStatus.label}
        </span>
        {liveStatus.timingText && (
          <span className={`text-[12px] font-medium truncate ${liveStatus.timingTone}`}>
            · {liveStatus.timingText}
          </span>
        )}
        <ChevronDown
          className={`w-3.5 h-3.5 text-black shrink-0 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </div>

      {isOpen && (
        <div
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          className="absolute left-0 top-full mt-1 w-full min-w-[280px] bg-white border border-gray-200 rounded-lg shadow-xl p-3 z-40"
        >
          <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-gray-100">
            <span className="text-xs font-semibold text-gray-800 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#FF6E04]" />
              Weekly Schedule
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-gray-400 hover:text-black text-xs font-bold px-1.5 py-0.5 rounded hover:bg-gray-100 cursor-pointer"
            >
              ✕
            </button>
          </div>
          <HoursList />
        </div>
      )}
    </div>
  );
}

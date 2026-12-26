"use client";

import React from "react";
import { WorkingDayHours } from "@/types";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function generateTimeOptions(): string[] {
  const times: string[] = [];
  for (let hour = 1; hour <= 12; hour++) {
    for (const minute of ["00", "30"]) {
      times.push(`${hour.toString().padStart(2, "0")}:${minute} AM`);
    }
  }
  for (let hour = 1; hour <= 12; hour++) {
    for (const minute of ["00", "30"]) {
      times.push(`${hour.toString().padStart(2, "0")}:${minute} PM`);
    }
  }
  return times;
}

const TIME_OPTIONS = generateTimeOptions();

function convertTo24Hour(time12h: string): string {
  if (!time12h) return "09:00";
  if (!/am|pm/i.test(time12h)) return time12h;
  const [time, period] = time12h.trim().split(" ");
  const [rawH, minutes] = time.split(":");
  let hours = parseInt(rawH, 10);
  if (period?.toUpperCase() === "PM" && hours !== 12) hours += 12;
  if (period?.toUpperCase() === "AM" && hours === 12) hours = 0;
  return `${hours.toString().padStart(2, "0")}:${minutes || "00"}`;
}

function convertTo12Hour(timeStr?: string): string {
  if (!timeStr) return "09:00 AM";
  if (/am|pm/i.test(timeStr)) return timeStr.trim();
  const [rawH, minutes] = timeStr.split(":");
  let hours = parseInt(rawH, 10);
  if (Number.isNaN(hours)) return "09:00 AM";
  const period = hours >= 12 ? "PM" : "AM";
  if (hours === 0) hours = 12;
  else if (hours > 12) hours -= 12;
  return `${hours.toString().padStart(2, "0")}:${minutes || "00"} ${period}`;
}

export const DEFAULT_WEEKLY_SCHEDULE: Record<string, WorkingDayHours> = {
  Monday: { is_open: "1", open_time: "09:00", close_time: "19:00", is24Hours: false },
  Tuesday: { is_open: "1", open_time: "09:00", close_time: "19:00", is24Hours: false },
  Wednesday: { is_open: "1", open_time: "09:00", close_time: "19:00", is24Hours: false },
  Thursday: { is_open: "1", open_time: "09:00", close_time: "19:00", is24Hours: false },
  Friday: { is_open: "1", open_time: "09:00", close_time: "19:00", is24Hours: false },
  Saturday: { is_open: "1", open_time: "10:00", close_time: "18:00", is24Hours: false },
  Sunday: { is_open: "0", open_time: "09:00", close_time: "18:00", is24Hours: false },
};

/**
 * Opening and Closing Hours Editor matching AE Forms/Timings.js
 * Stores canonical `WorkingDayHours` (`is_open`, `open_time`, `close_time`, `is24Hours`).
 */
export default function TimingsEditor({
  schedule,
  setSchedule,
  error,
}: {
  schedule: Record<string, WorkingDayHours>;
  setSchedule: React.Dispatch<React.SetStateAction<Record<string, WorkingDayHours>>>;
  error?: string;
}) {
  const safeSchedule =
    schedule && typeof schedule === "object" && Object.keys(schedule).length > 0
      ? schedule
      : DEFAULT_WEEKLY_SCHEDULE;

  const isEntryOpen = (entry?: WorkingDayHours) => {
    const raw = entry?.is_open as unknown;
    return raw === "1" || raw === 1 || raw === true || raw === "true";
  };

  const getDayEntry = (day: string): WorkingDayHours => {
    const direct = safeSchedule[day];
    if (direct) return direct;
    const lowerKey = Object.keys(safeSchedule).find(
      (k) => k.toLowerCase() === day.toLowerCase()
    );
    return (lowerKey ? safeSchedule[lowerKey] : undefined) || DEFAULT_WEEKLY_SCHEDULE[day];
  };

  const toggleDay = (day: string) => {
    setSchedule((prev) => {
      const base =
        prev && typeof prev === "object" && Object.keys(prev).length > 0
          ? prev
          : DEFAULT_WEEKLY_SCHEDULE;
      const cur = base[day] || { is_open: "0", open_time: "09:00", close_time: "19:00" };
      const currentlyOpen = isEntryOpen(cur);
      return {
        ...base,
        [day]: {
          ...cur,
          is_open: currentlyOpen ? "0" : "1",
          open_time: cur.open_time || "09:00",
          close_time: cur.close_time || "19:00",
          is24Hours: currentlyOpen ? false : cur.is24Hours,
        },
      };
    });
  };

  const toggle24Hours = (day: string) => {
    setSchedule((prev) => {
      const base =
        prev && typeof prev === "object" && Object.keys(prev).length > 0
          ? prev
          : DEFAULT_WEEKLY_SCHEDULE;
      const cur = base[day] || { is_open: "1", open_time: "09:00", close_time: "19:00" };
      const next24 = !cur.is24Hours;
      return {
        ...base,
        [day]: {
          ...cur,
          is_open: "1",
          is24Hours: next24,
          open_time: next24 ? "00:00" : "09:00",
          close_time: next24 ? "23:59" : "19:00",
        },
      };
    });
  };

  const updateTime = (day: string, field: "open_time" | "close_time", value12h: string) => {
    const val24 = convertTo24Hour(value12h);
    setSchedule((prev) => {
      const base =
        prev && typeof prev === "object" && Object.keys(prev).length > 0
          ? prev
          : DEFAULT_WEEKLY_SCHEDULE;
      return {
        ...base,
        [day]: {
          ...(base[day] || { is_open: "1", open_time: "09:00", close_time: "19:00" }),
          [field]: val24,
        },
      };
    });
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <span className="flex items-center">
          <h3 className="2xl:text-[16px] text-sm font-medium text-black">
            Opening and Closing Hours
          </h3>
          <span className="text-red-600 ml-1 font-semibold">*</span>
        </span>
        <button
          type="button"
          onClick={() => setSchedule(DEFAULT_WEEKLY_SCHEDULE)}
          className="text-xs font-medium text-orange-600 hover:text-orange-700 hover:underline cursor-pointer"
        >
          Reset to Default
        </button>
      </div>

      <div className="px-4 border border-gray-200 rounded-xl bg-white">
        {DAYS.map((day) => {
          const settings = getDayEntry(day);
          const isOpen = isEntryOpen(settings);
          const is24Hours =
            Boolean(settings.is24Hours) ||
            (settings.open_time === "00:00" && settings.close_time === "23:59");
          const fromTime12h = convertTo12Hour(settings.open_time);
          const toTime12h = convertTo12Hour(settings.close_time);

          return (
            <div
              key={day}
              className="flex flex-col md:flex-row items-start md:items-center justify-between py-3.5 border-b border-gray-100 last:border-0 gap-4"
            >
              <div className="flex items-center space-x-4 min-w-[140px]">
                <button
                  type="button"
                  onClick={() => toggleDay(day)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                    isOpen ? "bg-orange-500" : "bg-gray-300"
                  }`}
                  aria-label={`Toggle ${day}`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      isOpen ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
                <span className="text-gray-800 font-medium text-sm">{day}</span>
              </div>

              <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
                <div className="flex items-center space-x-2">
                  <span className="text-gray-500 text-sm">From</span>
                  <select
                    value={fromTime12h}
                    onChange={(e) => updateTime(day, "open_time", e.target.value)}
                    disabled={!isOpen || is24Hours}
                    className={`px-3 py-1 border rounded-md text-sm ${
                      isOpen && !is24Hours
                        ? "border-gray-300 text-gray-800 bg-white"
                        : "border-gray-200 text-gray-400 bg-gray-50"
                    } focus:outline-none focus:border-orange-500`}
                  >
                    {TIME_OPTIONS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center space-x-2">
                  <span className="text-gray-500 text-sm">To</span>
                  <select
                    value={toTime12h}
                    onChange={(e) => updateTime(day, "close_time", e.target.value)}
                    disabled={!isOpen || is24Hours}
                    className={`px-3 py-1 border rounded-md text-sm ${
                      isOpen && !is24Hours
                        ? "border-gray-300 text-gray-800 bg-white"
                        : "border-gray-200 text-gray-400 bg-gray-50"
                    } focus:outline-none focus:border-orange-500`}
                  >
                    {TIME_OPTIONS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                {isOpen && (
                  <div className="flex items-center space-x-2 ml-2">
                    <input
                      type="checkbox"
                      id={`24hours-${day}`}
                      checked={is24Hours}
                      onChange={() => toggle24Hours(day)}
                      className="w-4 h-4 accent-[#FF6E04] border-gray-300 rounded cursor-pointer"
                    />
                    <label
                      htmlFor={`24hours-${day}`}
                      className="text-sm text-gray-700 cursor-pointer whitespace-nowrap"
                    >
                      Open 24H
                    </label>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {error && <p className="text-red-500 text-xs mt-1.5 font-medium">{error}</p>}
    </div>
  );
}

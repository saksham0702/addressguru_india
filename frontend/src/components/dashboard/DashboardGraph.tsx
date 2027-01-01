"use client";

import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

const PIE_COLORS = ["#6C60F3", "#00C49F", "#FFBB28", "#FF8042", "#25D366"];

export function DashboardGraph({
  dailyTrend = [],
  totalCalls = 0,
  listingsCount = 0,
  propertiesCount = 0,
  marketplaceCount = 0,
  jobsCount = 0,
}: {
  totalViews?: number;
  totalCalls: number;
  totalLeads?: number;
  listingsCount: number;
  propertiesCount: number;
  marketplaceCount: number;
  jobsCount: number;
  dailyTrend?: Array<{ date: string; label: string; views: number; calls: number; whatsapp: number; leads: number }>;
}) {
  const barData =
    dailyTrend.length > 0
      ? dailyTrend.map((d) => ({
          day: d.label,
          views: d.views,
          calls: d.calls,
          whatsapp: d.whatsapp,
          leads: d.leads,
        }))
      : [
          { day: "Mon", views: 0, calls: 0, whatsapp: 0, leads: 0 },
          { day: "Tue", views: 0, calls: 0, whatsapp: 0, leads: 0 },
          { day: "Wed", views: 0, calls: 0, whatsapp: 0, leads: 0 },
          { day: "Thu", views: 0, calls: 0, whatsapp: 0, leads: 0 },
          { day: "Fri", views: 0, calls: 0, whatsapp: 0, leads: 0 },
          { day: "Sat", views: 0, calls: 0, whatsapp: 0, leads: 0 },
          { day: "Sun", views: 0, calls: 0, whatsapp: 0, leads: 0 },
        ];

  const pieData = [
    { name: "Businesses", value: listingsCount },
    { name: "Properties", value: propertiesCount },
    { name: "Marketplace", value: marketplaceCount },
    { name: "Jobs", value: jobsCount },
    { name: "Calls", value: totalCalls },
  ].filter((p) => p.value > 0);

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-2xs p-4 lg:p-5">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
        {/* Left 2 Columns: Real Last 7 Days Engagement BarChart */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-gray-900">Performance Overview</h3>
              <p className="text-xs text-gray-500">Real last 7 days views, calls, WhatsApp clicks &amp; leads across your listings</p>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-orange-50 text-[#FF6E04] border border-orange-200">
              Last 7 Days
            </span>
          </div>

          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 5, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "10px",
                    border: "1px solid #E2E8F0",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Bar dataKey="views" name="Views" fill="#FF6E04" radius={[4, 4, 0, 0]} />
                <Bar dataKey="calls" name="Calls" fill="#00C49F" radius={[4, 4, 0, 0]} />
                <Bar dataKey="whatsapp" name="WhatsApp" fill="#25D366" radius={[4, 4, 0, 0]} />
                <Bar dataKey="leads" name="Leads" fill="#6C60F3" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right 1 Column: Distribution Donut Chart */}
        <div className="border-t lg:border-t-0 lg:border-l border-gray-100 pt-4 lg:pt-0 lg:pl-5">
          <h3 className="text-sm font-bold text-gray-900 mb-1">Distribution</h3>
          <p className="text-xs text-gray-500 mb-2">Listings &amp; calls breakdown</p>
          <div className="h-[235px] w-full flex items-center justify-center">
            {pieData.length === 0 ? (
              <p className="text-xs text-slate-400">No listing activity yet</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="45%"
                    innerRadius={48}
                    outerRadius={76}
                    paddingAngle={3}
                  >
                    {pieData.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: "10px", fontSize: "12px" }} />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

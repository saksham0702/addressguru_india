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

const PIE_COLORS = ["#6C60F3", "#00C49F", "#FFBB28", "#FF8042", "#FF4560"];

/* ─── Exact AE Graph Card (recharts Performance BarChart + Distribution Donut PieChart) ─── */
export function DashboardGraph({
  totalViews,
  totalCalls,
  totalLeads,
  listingsCount,
  propertiesCount,
  marketplaceCount,
  jobsCount,
}: {
  totalViews: number;
  totalCalls: number;
  totalLeads: number;
  listingsCount: number;
  propertiesCount: number;
  marketplaceCount: number;
  jobsCount: number;
}) {
  const barData = [
    { day: "Mon", views: Math.max(40, Math.round(totalViews * 0.11)), leads: Math.max(2, Math.round(totalLeads * 0.12)) },
    { day: "Tue", views: Math.max(55, Math.round(totalViews * 0.14)), leads: Math.max(3, Math.round(totalLeads * 0.15)) },
    { day: "Wed", views: Math.max(48, Math.round(totalViews * 0.12)), leads: Math.max(4, Math.round(totalLeads * 0.14)) },
    { day: "Thu", views: Math.max(72, Math.round(totalViews * 0.17)), leads: Math.max(5, Math.round(totalLeads * 0.19)) },
    { day: "Fri", views: Math.max(66, Math.round(totalViews * 0.16)), leads: Math.max(4, Math.round(totalLeads * 0.16)) },
    { day: "Sat", views: Math.max(85, Math.round(totalViews * 0.18)), leads: Math.max(6, Math.round(totalLeads * 0.14)) },
    { day: "Sun", views: Math.max(50, Math.round(totalViews * 0.12)), leads: Math.max(2, Math.round(totalLeads * 0.1)) },
  ];

  const pieData = [
    { name: "Businesses", value: Math.max(1, listingsCount) },
    { name: "Properties", value: Math.max(1, propertiesCount) },
    { name: "Marketplace", value: Math.max(1, marketplaceCount) },
    { name: "Jobs", value: Math.max(1, jobsCount) },
    { name: "Phone Calls", value: Math.max(1, totalCalls > 0 ? 3 : 1) },
  ];

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-2xs p-4 lg:p-5">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
        {/* Left 2 Columns: Weekly Engagement BarChart */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-gray-900">Performance Overview</h3>
              <p className="text-xs text-gray-500">Weekly listing views &amp; customer inquiries across India</p>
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
                <YAxis tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "10px",
                    border: "1px solid #E2E8F0",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="views" name="Profile Views" fill="#FF6E04" radius={[6, 6, 0, 0]} />
                <Bar dataKey="leads" name="Leads" fill="#6C60F3" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right 1 Column: Distribution Donut Chart */}
        <div className="border-t lg:border-t-0 lg:border-l border-gray-100 pt-4 lg:pt-0 lg:pl-5">
          <h3 className="text-sm font-bold text-gray-900 mb-1">Distribution</h3>
          <p className="text-xs text-gray-500 mb-2">Listings breakdown by portal</p>
          <div className="h-[235px] w-full">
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
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import React, { useMemo } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  AreaChart,
  Area,
} from "recharts";
import {
  Building2,
  CheckCircle2,
  Clock,
  Crown,
  Gift,
  Users,
} from "lucide-react";

export interface BusinessAdminAnalyticsData {
  totalAnalyzed: number;
  planBreakdown: {
    paid: number;
    adminAssigned: number;
    expired: number;
    free: number;
  };
  roleBreakdown: {
    User: number;
    Agent: number;
    Editor: number;
    Admin: number;
  };
  leadBreakdown: {
    hot: number;
    warm: number;
    cold: number;
    new: number;
  };
  trend14Days: Array<{ date: string; total: number; paid: number }>;
  paidPlanBreakdown: Array<{ _id: string; price: number; total: number }>;
}

const KPI_CARDS = [
  { key: "total", label: "Total Listings", icon: Building2, iconBg: "bg-blue-50 text-blue-600", border: "border-slate-200/80" },
  { key: "approved", label: "Approved", icon: CheckCircle2, iconBg: "bg-emerald-50 text-emerald-600", border: "border-slate-200/80" },
  { key: "pending", label: "Pending Review", icon: Clock, iconBg: "bg-amber-50 text-amber-600", border: "border-slate-200/80" },
  { key: "paid", label: "Paid Plans", icon: Crown, iconBg: "bg-indigo-50 text-indigo-600", border: "border-slate-200/80" },
  { key: "free", label: "Free Plans", icon: Gift, iconBg: "bg-slate-100 text-slate-600", border: "border-slate-200/80" },
  { key: "agents", label: "Agent Listings", icon: Users, iconBg: "bg-orange-50 text-orange-600", border: "border-slate-200/80" },
];

export function BusinessListingsAnalytics({
  analytics = null,
  totallistings = 0,
  approvedlisting = 0,
  pendinglistsing = 0,
  rejectedlisting = 0,
  showCharts = true,
  activeFilters = {},
  onQuickFilter,
}: {
  analytics: BusinessAdminAnalyticsData | null;
  totallistings: number;
  approvedlisting: number;
  pendinglistsing: number;
  rejectedlisting: number;
  showCharts: boolean;
  activeFilters?: {
    planFilter?: string;
    statusFilter?: string;
    roleFilter?: string;
    leadFilter?: string;
  };
  onQuickFilter?: (key: string) => void;
}) {
  const computed = useMemo(() => {
    const planBreakdown = analytics?.planBreakdown || {
      paid: 0,
      adminAssigned: 0,
      expired: 0,
      free: 0,
    };
    const roleBreakdown = analytics?.roleBreakdown || {
      User: 0,
      Agent: 0,
      Editor: 0,
      Admin: 0,
    };
    const leadCounts = analytics?.leadBreakdown || {
      hot: 0,
      warm: 0,
      cold: 0,
      new: 0,
    };
    const trendData = Array.isArray(analytics?.trend14Days)
      ? analytics.trend14Days
      : [];
    const paidPlanBreakdown = Array.isArray(analytics?.paidPlanBreakdown)
      ? analytics.paidPlanBreakdown
      : [];

    const planData = [
      { name: "Paid (Active)", value: planBreakdown.paid, color: "#4F46E5" },
      ...(planBreakdown.adminAssigned > 0
        ? [{ name: "Admin Assigned", value: planBreakdown.adminAssigned, color: "#0EA5E9" }]
        : []),
      ...(planBreakdown.expired > 0
        ? [{ name: "Expired", value: planBreakdown.expired, color: "#F59E0B" }]
        : []),
      { name: "Free Plans", value: planBreakdown.free, color: "#94A3B8" },
    ];

    const roleData = [
      { name: "Users", count: roleBreakdown.User, fill: "#3B82F6" },
      { name: "Agents", count: roleBreakdown.Agent, fill: "#F97316" },
      { name: "Editors", count: roleBreakdown.Editor, fill: "#8B5CF6" },
      { name: "Admins", count: roleBreakdown.Admin, fill: "#10B981" },
    ];

    return {
      paid: planBreakdown.paid,
      adminAssigned: planBreakdown.adminAssigned,
      expired: planBreakdown.expired,
      free: planBreakdown.free,
      agentCount: roleBreakdown.Agent,
      userCount: roleBreakdown.User,
      planData,
      roleData,
      leadCounts,
      trendData,
      paidPlanBreakdown,
      totalAnalyzed: analytics?.totalAnalyzed || totallistings || 0,
    };
  }, [analytics, totallistings]);

  const kpiValues: Record<string, number> = {
    total: totallistings,
    approved: approvedlisting,
    pending: pendinglistsing,
    paid: computed.paid,
    free: computed.free,
    agents: computed.agentCount,
  };

  const totalPlanListings =
    computed.paid + computed.adminAssigned + computed.expired + computed.free;
  const paidPct =
    totalPlanListings > 0
      ? ((computed.paid / totalPlanListings) * 100).toFixed(1)
      : "0.0";

  const isKpiActive = (key: string) => {
    if (key === "paid") return activeFilters.planFilter === "paid";
    if (key === "free") return activeFilters.planFilter === "free";
    if (key === "approved") return activeFilters.statusFilter === "approved";
    if (key === "pending") return activeFilters.statusFilter === "pending";
    if (key === "agents") return activeFilters.roleFilter === "agent";
    return false;
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {KPI_CARDS.map((card) => {
          const Icon = card.icon;
          const active = isKpiActive(card.key);
          return (
            <button
              type="button"
              key={card.key}
              onClick={() => onQuickFilter && onQuickFilter(card.key)}
              title="Click to filter table"
              className={`text-left bg-white border rounded-xl px-4 py-3 shadow-xs flex items-center justify-between gap-2 transition-all cursor-pointer hover:border-blue-300 hover:shadow-sm ${
                active ? "border-blue-500 ring-2 ring-blue-100" : card.border
              }`}
            >
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-500 truncate">{card.label}</p>
                <p className="text-xl font-bold text-slate-800 mt-0.5 leading-tight">
                  {Number(kpiValues[card.key] || 0).toLocaleString()}
                </p>
              </div>
              <div
                className={`w-9 h-9 rounded-lg ${card.iconBg} flex items-center justify-center shrink-0`}
              >
                <Icon className="w-4 h-4" />
              </div>
            </button>
          );
        })}
      </div>

      {showCharts && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Paid vs Free Plans
                </h3>
                <p className="text-[11px] text-slate-400">{paidPct}% paid conversion</p>
              </div>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600">
                {computed.totalAnalyzed.toLocaleString()} total
              </span>
            </div>

            <div className="h-[135px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={computed.planData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={36}
                    outerRadius={54}
                    paddingAngle={3}
                  >
                    {computed.planData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      fontSize: "12px",
                      borderRadius: "8px",
                      border: "1px solid #e2e8f0",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] pt-1.5 border-t border-slate-100">
              {computed.planData.map((p) => (
                <div key={p.name} className="flex items-center gap-1">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: p.color }}
                  />
                  <span className="text-slate-500">{p.name}:</span>
                  <strong className="text-slate-800">{p.value}</strong>
                </div>
              ))}
            </div>
            {computed.paidPlanBreakdown.length > 0 && (
              <div className="mt-1.5 pt-1.5 border-t border-slate-100 flex flex-wrap gap-1 justify-center">
                {computed.paidPlanBreakdown.slice(0, 3).map((bp) => (
                  <span
                    key={bp._id}
                    className="text-[10px] px-1.5 py-0.5 rounded bg-slate-50 border border-slate-200/80 text-slate-600"
                  >
                    {bp._id}: <strong className="text-slate-800">{bp.total}</strong>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-xs flex flex-col justify-between">
            <div className="mb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Listings by Role
              </h3>
              <p className="text-[11px] text-slate-400">
                Users ({computed.userCount}) vs Agents ({computed.agentCount})
              </p>
            </div>

            <div className="h-[170px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={computed.roleData} margin={{ top: 6, right: 8, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      fontSize: "12px",
                      borderRadius: "8px",
                      border: "1px solid #e2e8f0",
                    }}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={36}>
                    {computed.roleData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-xs flex flex-col justify-between">
            <div className="mb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Status &amp; Lead Pipeline
              </h3>
              <p className="text-[11px] text-slate-400">
                Approval &amp; sales qualification breakdown
              </p>
            </div>

            <div className="space-y-2.5 my-auto">
              {[
                { label: "Approved", val: approvedlisting, max: totallistings || 1, bar: "bg-emerald-500" },
                { label: "Pending", val: pendinglistsing, max: totallistings || 1, bar: "bg-amber-400" },
                { label: "Rejected", val: rejectedlisting, max: totallistings || 1, bar: "bg-rose-400" },
              ].map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="font-medium text-slate-600">{row.label}</span>
                    <span className="font-bold text-slate-800">{row.val}</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${row.bar} rounded-full transition-all`}
                      style={{
                        width: `${Math.min(100, Math.round((row.val / row.max) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}

              <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-slate-100 text-center">
                {[
                  { k: "hot", label: "Hot", cls: "bg-red-50 text-red-600 hover:bg-red-100" },
                  { k: "warm", label: "Warm", cls: "bg-orange-50 text-orange-600 hover:bg-orange-100" },
                  { k: "cold", label: "Cold", cls: "bg-blue-50 text-blue-600 hover:bg-blue-100" },
                  { k: "new", label: "New", cls: "bg-purple-50 text-purple-600 hover:bg-purple-100" },
                ].map((b) => (
                  <button
                    type="button"
                    key={b.k}
                    onClick={() => onQuickFilter && onQuickFilter(`lead:${b.k}`)}
                    className={`rounded-lg py-1 px-1 transition-colors cursor-pointer ${b.cls} ${
                      activeFilters.leadFilter === b.k ? "ring-2 ring-slate-400" : ""
                    }`}
                  >
                    <p className="text-[10px] font-semibold">{b.label}</p>
                    <p className="text-xs font-bold">
                      {computed.leadCounts[b.k as keyof typeof computed.leadCounts]}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-xs flex flex-col justify-between">
            <div className="mb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                14-Day Activity Trend
              </h3>
              <p className="text-[11px] text-slate-400">Daily submissions vs paid upgrades</p>
            </div>

            <div className="h-[170px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={computed.trendData} margin={{ top: 6, right: 8, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="agIndiaTotalFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      fontSize: "12px",
                      borderRadius: "8px",
                      border: "1px solid #e2e8f0",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="total"
                    name="Total"
                    stroke="#3B82F6"
                    strokeWidth={2}
                    fill="url(#agIndiaTotalFill)"
                  />
                  <Area
                    type="monotone"
                    dataKey="paid"
                    name="Paid"
                    stroke="#10B981"
                    strokeWidth={2}
                    fill="none"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

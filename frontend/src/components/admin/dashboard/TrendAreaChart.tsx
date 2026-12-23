"use client";

import React from "react";
import { ResponsiveContainer, AreaChart, Area, Tooltip, XAxis } from "recharts";

export function TrendAreaChart({
  data,
  dataKey = "value",
  stroke = "#F97316",
  height = 95,
}: {
  data: { label: string; value: number }[];
  dataKey?: string;
  stroke?: string;
  height?: number;
}) {
  const gradId = `areaGrad-${stroke.replace("#", "")}`;
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 6, right: 4, left: 4, bottom: 0 }}>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={stroke} stopOpacity={0.28} />
              <stop offset="95%" stopColor={stroke} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <XAxis dataKey="label" hide />
          <Tooltip
            contentStyle={{ borderRadius: "8px", border: "1px solid #e7e5e4", fontSize: "11px" }}
          />
          <Area
            type="monotone"
            dataKey={dataKey}
            stroke={stroke}
            strokeWidth={2.2}
            fill={`url(#${gradId})`}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

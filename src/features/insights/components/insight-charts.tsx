"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type CompletionDatum = {
  name: string;
  observations: number;
  rate: number;
};

type TrendDatum = {
  date: string;
  eligible: number;
  reliability: number;
};

function percent(value: number) {
  return `${Math.round(value * 100)}%`;
}

function CompletionBarChart({ data }: { data: CompletionDatum[] }) {
  return (
    <div className="h-64 w-full" aria-label="Completion rate bar chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ left: -20, right: 8, top: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
          <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={12} />
          <YAxis
            tickFormatter={(value) => percent(Number(value))}
            tickLine={false}
            axisLine={false}
            fontSize={12}
            width={48}
          />
          <Tooltip
            formatter={(value, name) => [
              name === "rate" ? percent(Number(value)) : value,
              name === "rate" ? "Completion" : "Observations",
            ]}
            labelFormatter={(label) => `${label}`}
          />
          <Bar dataKey="rate" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function ReliabilityTrendChart({ data }: { data: TrendDatum[] }) {
  return (
    <div className="h-64 w-full" aria-label="Rolling 28-day reliability trend chart">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ left: -20, right: 8, top: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
          <XAxis dataKey="date" tickLine={false} axisLine={false} fontSize={12} minTickGap={20} />
          <YAxis
            domain={[0, 1]}
            tickFormatter={(value) => percent(Number(value))}
            tickLine={false}
            axisLine={false}
            fontSize={12}
            width={48}
          />
          <Tooltip
            formatter={(value, name) => [
              name === "reliability" ? percent(Number(value)) : value,
              name === "reliability" ? "Reliability" : "Eligible",
            ]}
          />
          <Line
            type="monotone"
            dataKey="reliability"
            stroke="hsl(var(--primary))"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export { CompletionBarChart, ReliabilityTrendChart };
export type { CompletionDatum, TrendDatum };

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { analyticsApi } from "../../api/analytics";
import { signalsApi } from "../../api/signals";

export const AnalyticsPage = () => {
  const [intersectionId, setIntersectionId] = useState<string | undefined>(undefined);

  const { data: signals = [] } = useQuery({
    queryKey: ["signals"],
    queryFn: signalsApi.getSignals,
  });

  const { data: overview } = useQuery({
    queryKey: ["analytics-overview", intersectionId],
    queryFn: () => analyticsApi.getTraffic(intersectionId),
  });

  const { data: patterns = [] } = useQuery({
    queryKey: ["analytics-patterns", intersectionId],
    queryFn: () => analyticsApi.getPatterns(intersectionId),
  });

  const { data: emergencyAnalytics } = useQuery({
    queryKey: ["analytics-emergency", intersectionId],
    queryFn: () => analyticsApi.getEmergency(intersectionId),
  });

  const { data: snapshots = [] } = useQuery({
    queryKey: ["analytics-snapshots", intersectionId],
    queryFn: () => analyticsApi.getSnapshots(intersectionId),
  });

  const dailyDensity = useMemo(() => {
    const byDay = new Map<number, { density: number; vehicles: number; count: number }>();
    patterns.forEach((pattern) => {
      const existing = byDay.get(pattern.dayOfWeek) ?? { density: 0, vehicles: 0, count: 0 };
      existing.density += pattern.averageDensity;
      existing.vehicles += pattern.averageVehicleCount;
      existing.count += 1;
      byDay.set(pattern.dayOfWeek, existing);
    });
    return Array.from(byDay.entries()).map(([day, values]) => ({
      day: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][day - 1] ?? `${day}`,
      density: Number((values.density / values.count || 0).toFixed(2)),
      vehicles: Number((values.vehicles / values.count || 0).toFixed(2)),
    }));
  }, [patterns]);

  const snapshotData = useMemo(() => {
    return snapshots
      .slice()
      .reverse()
      .map((snapshot) => ({
        label: new Date(snapshot.periodStart).toLocaleString(),
        speed: snapshot.metrics.averageSpeedKph,
        wait: snapshot.metrics.averageWaitTimeSeconds,
        optimization: snapshot.metrics.optimizedGreenTimePercentage,
      }));
  }, [snapshots]);

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">Analytics Intelligence</h1>
          <p className="text-sm text-slate-500">
            Historical performance, congestion trends, and emergency insights.
          </p>
        </div>
        <div>
          <label htmlFor="intersection" className="block text-xs font-medium text-slate-500">
            Intersection filter
          </label>
          <select
            id="intersection"
            className="mt-1 w-64 rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            value={intersectionId ?? ""}
            onChange={(event) => setIntersectionId(event.target.value || undefined)}
          >
            <option value="">All intersections</option>
            {signals.map((signal) => (
              <option key={signal.id} value={signal.intersectionId}>
                {signal.intersectionId}
              </option>
            ))}
          </select>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Speed and Wait Time Journey</h2>
          <p className="text-xs text-slate-500">Performance snapshots across analytics intervals</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={snapshotData}>
                <defs>
                  <linearGradient id="colorSpeed" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" stroke="#94A3B8" fontSize={11} />
                <YAxis stroke="#94A3B8" fontSize={11} />
                <Tooltip />
                <Area type="monotone" dataKey="speed" stroke="#0EA5E9" fill="url(#colorSpeed)" />
                <Area
                  type="monotone"
                  dataKey="wait"
                  stroke="#F97316"
                  fill="#F97316"
                  fillOpacity={0.2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Emergency Breakdown</h2>
          <p className="text-xs text-slate-500">Event types and response efficiency</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[
                    {
                      name: "Events",
                      value: emergencyAnalytics?.totalEmergencyEvents ?? 0,
                    },
                    {
                      name: "Optimized Signals",
                      value: overview?.metrics.averageVehicleCount ?? 0,
                    },
                  ]}
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  fill="#0F172A"
                >
                  <Legend />
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <dl className="mt-4 space-y-2 text-sm text-slate-600">
            <div className="flex justify-between">
              <dt>Average response time</dt>
              <dd className="font-semibold text-slate-900">
                {emergencyAnalytics?.averageResponseMinutes?.toFixed(1) ?? "--"} mins
              </dd>
            </div>
            <div className="flex justify-between">
              <dt>Recent events tracked</dt>
              <dd className="font-semibold text-slate-900">
                {emergencyAnalytics?.recentEvents.length ?? 0}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">Day-of-Week Congestion Trends</h2>
        <p className="text-xs text-slate-500">Average density and vehicle volumes</p>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dailyDensity}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="day" stroke="#94A3B8" fontSize={12} />
              <YAxis stroke="#94A3B8" fontSize={12} />
              <Tooltip />
              <Legend />
              <Bar dataKey="density" fill="#0EA5E9" name="Density (%)" />
              <Bar dataKey="vehicles" fill="#F97316" name="Vehicles/min" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
};



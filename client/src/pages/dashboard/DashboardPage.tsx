import { useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

import { analyticsApi } from "../../api/analytics";
import { logsApi } from "../../api/logs";
import { signalsApi } from "../../api/signals";
import { trafficApi, type TrafficReading } from "../../api/traffic";
import { useSocket } from "../../hooks/useSocket";
import { StatCard } from "../../components/common/StatCard";

const TRAFFIC_UPDATE_EVENT = "traffic:update";
const SIGNAL_UPDATE_EVENT = "signal:update";
const AI_DECISION_EVENT = "ai:decision";
const EMERGENCY_ALERT_EVENT = "emergency:alert";
const LOG_CREATED_EVENT = "log:created";

export const DashboardPage = () => {
  const queryClient = useQueryClient();

  const { data: liveTraffic = [] } = useQuery({
    queryKey: ["traffic-live"],
    queryFn: trafficApi.getLive,
  });

  const { data: signals = [] } = useQuery({
    queryKey: ["signals"],
    queryFn: signalsApi.getSignals,
  });

  const { data: analyticsOverview } = useQuery({
    queryKey: ["analytics-overview"],
    queryFn: () => analyticsApi.getTraffic(),
  });

  const { data: congestionPatterns = [] } = useQuery({
    queryKey: ["analytics-patterns"],
    queryFn: () => analyticsApi.getPatterns(),
  });

  const { data: emergencyAnalytics } = useQuery({
    queryKey: ["analytics-emergency"],
    queryFn: () => analyticsApi.getEmergency(),
  });

  const { data: recentLogs = [] } = useQuery({
    queryKey: ["logs-recent"],
    queryFn: () => logsApi.getAll(10),
  });

  useSocket(
    [
      {
        event: TRAFFIC_UPDATE_EVENT,
        handler: (rawPayload) => {
          const payload = rawPayload as TrafficReading;
          queryClient.setQueryData<TrafficReading[]>(["traffic-live"], (previous) => {
            if (!previous) {
              return [payload];
            }
            const existingIndex = previous.findIndex(
              (reading) => reading.id === payload.id || reading.laneId === payload.laneId,
            );
            if (existingIndex > -1) {
              const updated = [...previous];
              updated[existingIndex] = { ...payload, timestamp: payload.timestamp };
              return updated;
            }
            return [payload, ...previous].slice(0, 20);
          });
        },
      },
      {
        event: SIGNAL_UPDATE_EVENT,
        handler: () => {
          queryClient.invalidateQueries({ queryKey: ["signals"] });
        },
      },
      {
        event: AI_DECISION_EVENT,
        handler: () => {
          queryClient.invalidateQueries({ queryKey: ["analytics-overview"] });
        },
      },
      {
        event: EMERGENCY_ALERT_EVENT,
        handler: () => {
          queryClient.invalidateQueries({ queryKey: ["analytics-emergency"] });
        },
      },
      {
        event: LOG_CREATED_EVENT,
        handler: () => {
          queryClient.invalidateQueries({ queryKey: ["logs-recent"] });
        },
      },
    ],
    [queryClient],
  );

  const hourlyPatternData = useMemo(() => {
    return congestionPatterns.slice(0, 24).map((pattern) => ({
      hour: `${pattern.hour}:00`,
      density: Number(pattern.averageDensity.toFixed(2)),
      vehicles: Number(pattern.averageVehicleCount.toFixed(2)),
    }));
  }, [congestionPatterns]);

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-lg font-semibold text-slate-900">Network Overview</h2>
        <p className="text-sm text-slate-500">Real-time metrics across monitored intersections.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Avg Speed"
            value={`${analyticsOverview?.metrics.averageSpeedKph?.toFixed(1) ?? "--"} km/h`}
            icon="[SP]"
            change={{ value: 4.2, label: "vs. previous hour" }}
          />
          <StatCard
            title="Vehicle Throughput"
            value={`${analyticsOverview?.metrics.averageVehicleCount?.toFixed(0) ?? "--"}/min`}
            icon="[VF]"
            change={{ value: 2.1, label: "vs. previous hour" }}
          />
          <StatCard
            title="Congestion Index"
            value={`${analyticsOverview?.metrics.averageDensity?.toFixed(1) ?? "--"}%`}
            icon="[CI]"
            change={{ value: -3.7, label: "compared to baseline" }}
            highlight="success"
          />
          <StatCard
            title="Emergency Events"
            value={emergencyAnalytics?.totalEmergencyEvents ?? 0}
            icon="[EM]"
            change={{ value: emergencyAnalytics?.averageResponseMinutes ?? 0, label: "avg response (mins)" }}
            highlight="danger"
          />
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="col-span-2 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Hourly Congestion Forecast</h3>
              <p className="text-xs text-slate-500">Density and vehicle count projections</p>
            </div>
          </div>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={hourlyPatternData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="hour" stroke="#94A3B8" fontSize={12} />
                <YAxis yAxisId="left" stroke="#0EA5E9" fontSize={12} />
                <YAxis yAxisId="right" orientation="right" stroke="#F97316" fontSize={12} />
                <Tooltip />
                <Line yAxisId="left" type="monotone" dataKey="density" stroke="#0EA5E9" strokeWidth={2} />
                <Line yAxisId="right" type="monotone" dataKey="vehicles" stroke="#F97316" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900">Emergency Response</h3>
          <p className="text-xs text-slate-500">Recent high-priority events</p>
          <div className="mt-4 space-y-3">
            {emergencyAnalytics?.recentEvents?.length ? (
              emergencyAnalytics.recentEvents.map((event) => (
                <div key={event.id} className="rounded-lg border border-rose-100 bg-rose-50 p-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-rose-700">{event.intersectionId ?? "Unknown site"}</span>
                    <span className="text-xs text-rose-500">
                      {new Date(event.occurredAt).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-rose-600">{event.message}</p>
                  <p className="mt-2 text-xs text-rose-400">
                    Response time: {event.responseTimeMinutes?.toFixed(1) ?? "--"} mins
                  </p>
                </div>
              ))
            ) : (
              <p className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
                No emergency events recorded in the last 30 days.
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900">Live Traffic Feed</h3>
          <p className="text-xs text-slate-500">Latest sensor updates across intersections</p>
          <div className="mt-3 max-h-64 overflow-y-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-3 py-2 text-left">Intersection</th>
                  <th className="px-3 py-2 text-left">Lane</th>
                  <th className="px-3 py-2 text-right">Vehicles</th>
                  <th className="px-3 py-2 text-right">Speed (km/h)</th>
                  <th className="px-3 py-2 text-center">Emergency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {liveTraffic.slice(0, 12).map((reading) => (
                  <tr key={`${reading.intersectionId}-${reading.laneId}`}>
                    <td className="px-3 py-2 font-medium text-slate-800">{reading.intersectionId}</td>
                    <td className="px-3 py-2 text-slate-500">{reading.laneId}</td>
                    <td className="px-3 py-2 text-right font-semibold text-slate-700">
                      {reading.vehicleCount}
                    </td>
                    <td className="px-3 py-2 text-right text-slate-500">
                      {reading.averageSpeedKph.toFixed(1)}
                    </td>
                    <td className="px-3 py-2 text-center">
                      {reading.emergencyDetected ? (
                        <span className="rounded-full bg-rose-100 px-2 py-1 text-xs font-medium text-rose-600">
                          Active
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-600">
                          Clear
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900">Signal Operations</h3>
          <p className="text-xs text-slate-500">Adaptive plans and current operating modes</p>
          <div className="mt-3 space-y-3">
            {signals.map((signal) => (
              <div key={signal.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{signal.intersectionId}</p>
                    <p className="text-xs text-slate-500">
                      Mode: <span className="capitalize">{signal.mode}</span>
                    </p>
                  </div>
                  <div className="text-xs text-slate-400">
                    Updated {new Date(signal.lastUpdatedAt).toLocaleTimeString()}
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-md bg-white p-2 shadow-sm">
                    <p className="font-medium text-slate-700">North/South</p>
                    <p className="mt-1 text-slate-500">
                      G:{signal.currentPlan.northSouth.green}s Y:{signal.currentPlan.northSouth.yellow}s R:
                      {signal.currentPlan.northSouth.red}s
                    </p>
                  </div>
                  <div className="rounded-md bg-white p-2 shadow-sm">
                    <p className="font-medium text-slate-700">East/West</p>
                    <p className="mt-1 text-slate-500">
                      G:{signal.currentPlan.eastWest.green}s Y:{signal.currentPlan.eastWest.yellow}s R:
                      {signal.currentPlan.eastWest.red}s
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-base font-semibold text-slate-900">Recent System Activity</h3>
        <p className="text-xs text-slate-500">Chronological audit of system and operator events</p>
        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {recentLogs.map((log) => (
            <div key={log.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-wide text-slate-500">
                  {log.category}
                </span>
                <span className="text-xs text-slate-400">
                  {new Date(log.createdAt).toLocaleTimeString()}
                </span>
              </div>
              <p className="mt-2 font-medium text-slate-800">{log.message}</p>
              {log.intersectionId ? (
                <p className="mt-1 text-xs text-slate-500">Intersection: {log.intersectionId}</p>
              ) : null}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};



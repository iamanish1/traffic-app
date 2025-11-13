import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { signalsApi, type SignalPlan, type Signal } from "../../api/signals";
import { StatCard } from "../../components/common/StatCard";

const defaultEmergencyPlan: SignalPlan = {
  northSouth: { green: 60, yellow: 4, red: 20 },
  eastWest: { green: 20, yellow: 4, red: 60 },
};

export const SignalManagementPage = () => {
  const queryClient = useQueryClient();
  const { data: signals = [] } = useQuery({
    queryKey: ["signals"],
    queryFn: signalsApi.getSignals,
  });

  const [selectedIntersectionId, setSelectedIntersectionId] = useState<string | null>(null);
  const [planDraft, setPlanDraft] = useState<SignalPlan | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isEmergencyMode, setIsEmergencyMode] = useState(false);

  const selectedSignal = useMemo<Signal | undefined>(
    () => signals.find((signal) => signal.intersectionId === selectedIntersectionId) ?? signals[0],
    [signals, selectedIntersectionId],
  );

  useEffect(() => {
    if (selectedSignal) {
      setSelectedIntersectionId(selectedSignal.intersectionId);
      setPlanDraft(selectedSignal.currentPlan);
      setIsEmergencyMode(selectedSignal.mode === "emergency");
    }
  }, [selectedSignal?.intersectionId]);

  const updateSignalMutation = useMutation({
    mutationFn: signalsApi.updateSignal,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["signals"] });
      setStatusMessage("Signal plan updated successfully.");
      setIsEmergencyMode(false);
    },
  });

  const overrideSignalMutation = useMutation({
    mutationFn: signalsApi.overrideSignal,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["signals"] });
      setStatusMessage("Manual override applied.");
      setIsEmergencyMode(false);
    },
  });

  const emergencyMutation = useMutation({
    mutationFn: signalsApi.triggerEmergency,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["signals"] });
      setStatusMessage("Emergency priority activated.");
      setIsEmergencyMode(true);
    },
  });

  const handlePlanChange = (phase: "northSouth" | "eastWest", field: "green" | "yellow" | "red", value: number) => {
    setPlanDraft((current) =>
      current
        ? {
            ...current,
            [phase]: {
              ...current[phase],
              [field]: value,
            },
          }
        : current,
    );
  };

  const handleUpdatePlan = async () => {
    if (!planDraft || !selectedIntersectionId) {
      return;
    }
    await updateSignalMutation.mutateAsync({
      intersectionId: selectedIntersectionId,
      plan: planDraft,
      mode: "auto",
      reason: "Plan updated via dashboard",
    });
  };

  const handleManualOverride = async () => {
    if (!planDraft || !selectedIntersectionId) {
      return;
    }
    await overrideSignalMutation.mutateAsync({
      intersectionId: selectedIntersectionId,
      plan: planDraft,
      reason: "Manual override from dashboard",
    });
  };

  const handleEmergency = async () => {
    if (!selectedIntersectionId) {
      return;
    }
    await emergencyMutation.mutateAsync({
      intersectionId: selectedIntersectionId,
      plan: defaultEmergencyPlan,
    });
    setPlanDraft(defaultEmergencyPlan);
  };

  if (!planDraft || !selectedSignal) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500 shadow-sm">
        No signals available yet. Sensor ingestion will automatically register intersections.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Intersections Managed"
          value={signals.length}
          icon="[NM]"
          change={{ value: 5.6, label: "AI timing efficiency" }}
        />
        <StatCard
          title="Active Auto Mode"
          value={`${signals.filter((signal) => signal.mode === "auto").length}`}
          icon="[AU]"
          change={{ value: 8.2, label: "auto-optimized signals" }}
          highlight="success"
        />
        <StatCard
          title="Emergency Mode"
          value={signals.filter((signal) => signal.mode === "emergency").length}
          icon="[EM]"
          change={{ value: 2.4, label: "currently prioritized" }}
          highlight="danger"
        />
        <StatCard
          title="Manual Overrides"
          value={signals.filter((signal) => signal.mode === "manual").length}
          icon="[MO]"
          change={{ value: -1.2, label: "pending review" }}
        />
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Signal Control Panel</h2>
            <p className="text-sm text-slate-500">
              Adjust cycle timings, apply manual control, or enable emergency preemption.
            </p>
          </div>
          <div>
            <label htmlFor="intersection" className="block text-xs font-medium text-slate-500">
              Intersection
            </label>
            <select
              id="intersection"
              className="mt-1 w-60 rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              value={selectedIntersectionId ?? ""}
              onChange={(event) => setSelectedIntersectionId(event.target.value)}
            >
              {signals.map((signal) => (
                <option key={signal.id} value={signal.intersectionId}>
                  {signal.intersectionId} ({signal.mode})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {(["northSouth", "eastWest"] as const).map((direction) => (
            <div key={direction} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <h3 className="text-sm font-semibold text-slate-800">
                {direction === "northSouth" ? "North / South" : "East / West"}
              </h3>
              <div className="mt-3 grid grid-cols-3 gap-3 text-sm">
                {(["green", "yellow", "red"] as const).map((phase) => (
                  <label key={phase} className="flex flex-col">
                    <span className="text-xs font-medium capitalize text-slate-500">{phase}</span>
                    <input
                      type="number"
                      min={5}
                      max={120}
                      value={planDraft[direction][phase]}
                      onChange={(event) =>
                        handlePlanChange(direction, phase, Number(event.target.value) || 0)
                      }
                      className="mt-1 rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>

        {statusMessage ? (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
            {statusMessage}
          </div>
        ) : null}

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            onClick={handleUpdatePlan}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            disabled={updateSignalMutation.isPending}
          >
            {updateSignalMutation.isPending ? "Updating..." : "Set Auto Plan"}
          </button>
          <button
            onClick={handleManualOverride}
            className="rounded-md bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-900"
            disabled={overrideSignalMutation.isPending}
          >
            {overrideSignalMutation.isPending ? "Applying..." : "Manual Override"}
          </button>
          <button
            onClick={handleEmergency}
            className={`rounded-md px-4 py-2 text-sm font-semibold ${
              isEmergencyMode ? "bg-rose-500 text-white hover:bg-rose-600" : "bg-rose-600 text-white hover:bg-rose-700"
            }`}
            disabled={emergencyMutation.isPending}
          >
            {emergencyMutation.isPending ? "Activating..." : "Activate Emergency"}
          </button>
        </div>
      </section>
    </div>
  );
};



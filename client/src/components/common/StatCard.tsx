interface StatCardProps {
  title: string;
  value: string | number;
  icon?: string;
  change?: {
    value: number;
    label: string;
  };
  highlight?: "default" | "success" | "danger";
}

const highlightClasses: Record<NonNullable<StatCardProps["highlight"]>, string> = {
  default: "border-slate-200 bg-white text-slate-900",
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  danger: "border-rose-200 bg-rose-50 text-rose-800",
};

export const StatCard = ({ title, value, icon, change, highlight = "default" }: StatCardProps) => {
  return (
    <div className={`flex flex-col rounded-xl border p-4 shadow-sm ${highlightClasses[highlight]}`}>
      <div className="flex items-center justify-between text-sm font-medium">
        <span>{title}</span>
        {icon ? <span className="text-lg">{icon}</span> : null}
      </div>
      <div className="mt-3 text-2xl font-semibold">{value}</div>
      {change ? (
        <div className="mt-2 text-xs text-slate-500">
          <span className={change.value >= 0 ? "text-emerald-600" : "text-rose-600"}>
            {change.value >= 0 ? "+" : "-"}
            {Math.abs(change.value)}%
          </span>{" "}
          {change.label}
        </div>
      ) : null}
    </div>
  );
};



const TONES = {
  green: "bg-emerald-100 text-emerald-700",
  blue: "bg-sky-100 text-sky-700",
  yellow: "bg-amber-100 text-amber-700",
  pink: "bg-pink-100 text-pink-700",
  gray: "bg-slate-200 text-slate-600",
  violet: "bg-violet-100 text-violet-700",
};

export function Badge({ tone = "gray", children }) {
  return (
    <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold ${TONES[tone]}`}>
      {children}
    </span>
  );
}

const STATUS = {
  requested: ["yellow", "Requested"],
  unpaid: ["pink", "Unpaid"],
  partial: ["yellow", "Part paid"],
  paid: ["green", "Paid"],
  void: ["gray", "Void"],
  completed: ["green", "Completed"],
  in_progress: ["blue", "In Progress"],
  scheduled: ["yellow", "Scheduled"],
  cancelled: ["pink", "Cancelled"],
  active: ["green", "Active"],
  on_leave: ["yellow", "On leave"],
  inactive: ["gray", "Inactive"],
  available: ["green", "Available"],
  occupied: ["violet", "Occupied"],
  maintenance: ["yellow", "Maintenance"],
};

export function StatusBadge({ status }) {
  const [tone, label] = STATUS[status] || ["gray", status || "—"];
  return <Badge tone={tone}>{label}</Badge>;
}

import { WORKFLOW_STEPS } from "./mirrorData";

export function WorkflowSection({ theme }) {
  return (
    <div className="space-y-3">
      {WORKFLOW_STEPS.map((step, i) => (
        <div key={i} className="flex items-start gap-3">
          <div
            className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-bold"
            style={{
              backgroundColor: theme.accent + "20",
              color: theme.accent,
            }}
          >
            {i + 1}
          </div>
          <div>
            <span
              className="text-sm font-bold"
              style={{ color: theme.primaryText }}
            >
              {step.title}
            </span>
            <p
              className="text-xs mt-0.5"
              style={{ color: theme.secondaryText }}
            >
              {step.description}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

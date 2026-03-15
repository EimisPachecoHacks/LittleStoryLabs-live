"use client";

import { useTheme } from "@/context/ThemeContext";

export function ProgressSteps({ currentStep }) {
  const { theme } = useTheme();

  const steps = [
    { label: "Your Buddy Studio" },
    { label: "Learning Adventure" },
    { label: "My Adventure Journey" },
  ];

  return (
    <div className="flex items-center justify-center mb-2 w-full max-w-4xl mx-auto px-4">
      {steps.map((step, index) => {
        const isActive = index === currentStep;

        return (
          <div
            key={index}
            className="relative flex-1 flex items-center justify-center h-10 sm:h-12"
            style={{
              zIndex: steps.length - index,
            }}
          >
            {/* Main Background with Shadow */}
            <div
              className="absolute inset-0 shadow-sm transition-colors duration-300"
              style={{
                backgroundColor: isActive ? theme.accent : "#ffffff",
                borderTopLeftRadius: index === 0 ? "0.75rem" : "0",
                borderBottomLeftRadius: index === 0 ? "0.75rem" : "0",
                borderTopRightRadius: "0",
                borderBottomRightRadius: "0",
              }}
            />

            {/* Right Arrow (for all steps) */}
            <div
              className="absolute right-0 top-1/2 w-10 h-10 transform translate-x-1/2 -translate-y-1/2 rotate-45 border-t-[3px] border-r-[3px] z-10 transition-colors duration-300"
              style={{
                backgroundColor: isActive ? theme.accent : "#ffffff",
                borderColor: isActive ? "#ffffff" : "#E5E7EB",
              }}
            />

            {/* Text Label */}
            <div
              className="relative z-20 font-bold text-xs sm:text-sm md:text-base select-none whitespace-nowrap transition-colors duration-300"
              style={{
                color: isActive ? "#ffffff" : theme.secondaryText,
                paddingLeft: index === 0 ? 0 : "1.5rem",
              }}
            >
              {step.label}
            </div>
          </div>
        );
      })}
    </div>
  );
}

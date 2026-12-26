"use client";

import React from "react";

export interface FormStep {
  step: number;
  title: string;
  description: string;
  active: boolean;
  completed: boolean;
}

/**
 * Exact AE Forms/Steps stepper with L-connector & arrow SVGs.
 */
export default function FormSteps({
  steps,
  onStepClick,
}: {
  steps: FormStep[];
  onStepClick?: (stepNumber: number) => void;
}) {
  return (
    <>
      {/* Desktop View */}
      <div className="hidden md:flex items-start justify-between gap-3 w-full">
        {steps.map((step, index) => {
          const isLit = step.active || step.completed;
          return (
            <React.Fragment key={step.step}>
              <div
                onClick={() => step.completed && onStepClick?.(step.step)}
                className={`flex items-start gap-3 flex-1 min-w-0 ${
                  step.completed && onStepClick ? "cursor-pointer" : ""
                }`}
              >
                <span
                  className={`${
                    isLit ? "bg-[#FF6E04]" : "bg-black"
                  } text-white shrink-0 rounded-full flex font-bold text-base items-center justify-center h-10 w-10 shadow-xs`}
                >
                  {step.completed && !step.active ? "✓" : step.step}
                </span>
                <div className="min-w-0 flex-1 pt-0.5">
                  <h5
                    className={`text-sm font-semibold leading-snug break-words ${
                      isLit ? "text-[#FF6E04]" : "text-[#323232]"
                    }`}
                  >
                    {step.title}
                  </h5>
                  <p className="text-[11px] leading-4 text-[#5B5B5B] mt-0.5 break-words">
                    {step.description}
                  </p>
                </div>
              </div>

              {index < steps.length - 1 && (
                <div className="flex items-center pt-5 shrink-0 w-6 lg:w-10">
                  <div
                    className={`h-0.5 w-full rounded-full ${
                      step.completed ? "bg-[#FF6E04]" : "bg-gray-300"
                    }`}
                  />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Mobile View matching AE */}
      <div className="md:hidden flex items-start px-2 py-2 overflow-x-auto hide-scroll">
        {steps.map((step, index) => {
          const isLit = step.active || step.completed;
          return (
            <div key={step.step} className="flex items-center">
              <div
                className="flex flex-col items-center cursor-pointer"
                onClick={() => step.completed && onStepClick?.(step.step)}
              >
                <div
                  className={`${
                    isLit ? "bg-[#FF6E04]" : "bg-black"
                  } text-white rounded-full flex items-center justify-center h-8 w-8 font-bold text-sm mb-2`}
                >
                  {step.completed && !step.active ? "✓" : step.step}
                </div>
                <p className="text-[11px] font-semibold text-center text-[#323232] w-14 leading-tight line-clamp-2">
                  {step.title}
                </p>
              </div>

              {index < steps.length - 1 && (
                <div className="relative bottom-5 px-1">
                  <svg width="24" height="10" viewBox="0 0 31 10" fill="none">
                    <path
                      d="M30.3784 4.95776L24.0777 0V4.53015H1.37856V4.52057H0.662529V4.53015H0V5.38677H0.662529V5.39395H1.37856V5.38677H24.0777V9.91452L30.3784 4.95776Z"
                      fill={isLit ? "#FF6E04" : "#000000"}
                    />
                  </svg>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

import React from "react";
import { motion } from "framer-motion";
import { FiCheck } from "react-icons/fi";

export default function PredictionStepper({ steps, currentStep, onStepClick }) {
  return (
    <div className="flex items-center gap-0 mb-8 overflow-x-auto pb-2">
      {steps.map((step, index) => {
        const isCompleted = index < currentStep;
        const isCurrent = index === currentStep;
        const isUpcoming = index > currentStep;

        return (
          <React.Fragment key={step.key}>
            <button
              onClick={() => isCompleted && onStepClick?.(index)}
              disabled={isUpcoming}
              className={`stepper-step ${isCompleted ? "stepper-done" : ""} ${isCurrent ? "stepper-active" : ""} ${isUpcoming ? "stepper-upcoming" : ""}`}
            >
              <span className="stepper-circle">
                {isCompleted ? <FiCheck size={13} /> : <span>{index + 1}</span>}
              </span>
              <span className="stepper-label">{step.label}</span>
            </button>
            {index < steps.length - 1 && (
              <div className={`stepper-line ${isCompleted ? "stepper-line-done" : ""}`} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

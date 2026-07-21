"use client";

import { useReportWebVitals } from "next/web-vitals";

export function WebVitals() {
  useReportWebVitals((metric) => {
    // In production, you can send this metric to your analytics database
    if (process.env.NODE_ENV === "development") {
      console.log("Core Web Vital:", metric);
    }
  });

  return null;
}

import Chart from "react-apexcharts";
import { ApexOptions } from "apexcharts";
import { useState } from "react";
import { Dropdown } from "../ui/dropdown/Dropdown";
import { DropdownItem } from "../ui/dropdown/DropdownItem";
import { MoreDotIcon } from "../../icons";

/* ---------------- TYPES ---------------- */
type Risk = {
  score: number;   // 0–100
  level: string;   // LOW | MODERATE | HIGH
  reasons?: string[];
};

type Props = {
  risk?: Risk | null;
};

/* ---------------- COMPONENT ---------------- */
export default function RiskMeter({ risk }: Props) {
  const riskScore =
    typeof risk?.score === "number" && Number.isFinite(risk.score)
      ? Math.min(Math.max(risk.score, 0), 100)
      : 0;

  const [isOpen, setIsOpen] = useState(false);

  const color =
    riskScore > 75
      ? "#D92D20"
      : riskScore > 40
      ? "#F79009"
      : "#039855";

  const options: ApexOptions = {
    colors: [color],
    chart: {
      fontFamily: "Outfit, sans-serif",
      type: "radialBar",
      height: 330,
      sparkline: { enabled: true },
    },
    plotOptions: {
      radialBar: {
        startAngle: -90,
        endAngle: 90,
        hollow: { size: "75%" },
        track: {
          background: "#E4E7EC",
          strokeWidth: "100%",
          margin: 5,
        },
        dataLabels: {
          name: { show: false },
          value: {
            fontSize: "32px",
            fontWeight: "600",
            offsetY: -35,
            color: "currentColor",
            formatter: (val) => `${Math.round(val)}%`,
          },
        },
      },
    },
    fill: {
      type: "solid",
      colors: [color],
    },
    stroke: { lineCap: "round" },
    labels: ["Risk Score"],
  };

  const riskLevelLabel =
    riskScore > 75
      ? "High Risk"
      : riskScore > 40
      ? "Moderate Risk"
      : "Low Risk";

  const riskBadgeClass =
    riskScore > 75
      ? "text-red-600 bg-red-100 dark:bg-red-500/15 dark:text-red-400"
      : riskScore > 40
      ? "text-yellow-600 bg-yellow-100 dark:bg-yellow-500/15 dark:text-yellow-400"
      : "text-green-600 bg-green-100 dark:bg-green-500/15 dark:text-green-400";

  return (
    <div className="rounded-2xl border border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="px-5 pt-5 bg-white shadow-default rounded-2xl pb-11 dark:bg-gray-900 sm:px-6 sm:pt-6">
        {/* HEADER */}
        <div className="flex justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
              Risk Meter
            </h3>
            <p className="mt-1 text-gray-500 text-theme-sm dark:text-gray-400">
              Current risk score based on analysis
            </p>
          </div>

          {/* DROPDOWN */}
          {/* <div className="relative inline-block">
            <button onClick={() => setIsOpen(!isOpen)}>
              <MoreDotIcon className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 size-6" />
            </button>
            <Dropdown
              isOpen={isOpen}
              onClose={() => setIsOpen(false)}
              className="w-40 p-2"
            >
              <DropdownItem onItemClick={() => setIsOpen(false)}>
                View Details
              </DropdownItem>
              <DropdownItem onItemClick={() => setIsOpen(false)}>
                Export Report
              </DropdownItem>
            </Dropdown>
          </div> */}
        </div>

        {/* CHART */}
        <div className="relative">
          <Chart
            options={options}
            series={[riskScore]}
            type="radialBar"
            height={330}
          />

          <span
            className={`absolute left-1/2 top-full -translate-x-1/2 -translate-y-[95%] rounded-full px-3 py-1 text-xs font-medium ${riskBadgeClass}`}
          >
            {riskLevelLabel}
          </span>
        </div>

        {/* DESCRIPTION */}
        <p className="mx-auto mt-10 w-full max-w-[380px] text-center text-sm text-gray-500 sm:text-base">
          Risk is currently at{" "}
          <span className="font-semibold">{riskScore}%</span>. Recommended to{" "}
          <span className="font-medium">
            {riskScore > 75
              ? "mitigate immediately"
              : riskScore > 40
              ? "monitor closely"
              : "maintain current defenses"}
          </span>.
        </p>
      </div>
    </div>
  );
}

"use client";

import { useSettingsStore } from "@/stores/settings.store";
import { useEffect, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function PingChart({ deviceId }) {
  const [history, setHistory] = useState([]);
  const { settings } = useSettingsStore();

  useEffect(() => {
    loadHistory();

    // Refresh every 3 seconds
    const interval = setInterval(loadHistory, 3000);
    return () => clearInterval(interval);
  }, [deviceId]);

  const loadHistory = async () => {
    try {
      const limit = settings?.ping_history_count || 30;
      const data = await window.electron.db.all(
        "SELECT * FROM ping_history WHERE device_id = ? ORDER BY timestamp DESC LIMIT ?",
        [deviceId, limit],
      );

      const chartData = data.reverse().map((item, index) => ({
        index,
        ping: item.ping_time || 0,
        status: item.status,
      }));

      setHistory(chartData);
    } catch (error) {
      console.error("Load ping history error:", error);
    }
  };

  return (
    <ResponsiveContainer width="100%" height={150}>
      <LineChart data={history}>
        <CartesianGrid strokeDasharray="3 3" stroke="#4C566A" />
        <XAxis
          dataKey="index"
          stroke="#D8DEE9"
          tick={{ fill: "#D8DEE9", fontSize: 12 }}
        />
        <YAxis
          stroke="#D8DEE9"
          tick={{ fill: "#D8DEE9", fontSize: 12 }}
          label={{
            value: "ms",
            angle: -90,
            position: "insideLeft",
            fill: "#D8DEE9",
          }}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "#2E3440",
            border: "1px solid #4C566A",
            borderRadius: "8px",
            color: "#ECEFF4",
          }}
        />
        <Line
          type="monotone"
          dataKey="ping"
          stroke="#88C0D0"
          strokeWidth={2}
          dot={{ fill: "#88C0D0", r: 3 }}
          activeDot={{ r: 5 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

"use client";

import { BranchCard } from "@/components/dashboard/BranchCard";
import { Header } from "@/components/layout/Header";
import { useDevicesStore } from "@/stores/devices.store";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";

export default function DashboardPage() {
  const { branches, fetchBranches, fetchAllDevices, startPingMonitoring } =
    useDevicesStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    setLoading(true);

    // Fetch branches and devices
    await fetchBranches();
    const allDevices = await fetchAllDevices();

    // Start ping monitoring for dashboard devices
    const dashboardDevices = allDevices.filter((d) => d.is_dashboard_visible);
    if (dashboardDevices.length > 0) {
      await startPingMonitoring(dashboardDevices);
    }

    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-nord-8" />
      </div>
    );
  }

  return (
    <>
      <Header title="Dashboard" />

      <main className="flex-1 overflow-auto p-6">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-6"
        >
          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <StatsCard
              title="Total Branches"
              value={branches.length}
              color="from-nord-8 to-nord-9"
            />
            <StatsCard
              title="Online Devices"
              value="--"
              color="from-nord-14 to-nord-14"
            />
            <StatsCard
              title="Warnings"
              value="--"
              color="from-nord-13 to-nord-13"
            />
            <StatsCard
              title="Offline"
              value="--"
              color="from-nord-11 to-nord-11"
            />
          </div>

          {/* Branches */}
          <div className="space-y-6">
            {branches.map((branch, index) => (
              <motion.div
                key={branch.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <BranchCard branch={branch} />
              </motion.div>
            ))}

            {branches.length === 0 && (
              <div className="text-center py-12 text-nord-4">
                No branches configured yet. Go to Devices to add branches.
              </div>
            )}
          </div>
        </motion.div>
      </main>
    </>
  );
}

function StatsCard({ title, value, color }) {
  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      className={`bg-gradient-to-br ${color} p-6 rounded-xl shadow-lg text-white`}
    >
      <p className="text-sm opacity-90">{title}</p>
      <p className="text-3xl font-bold mt-2">{value}</p>
    </motion.div>
  );
}

"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDevicesStore } from "@/stores/devices.store";
import { motion } from "framer-motion";
import { Activity, Store } from "lucide-react";
import { useEffect, useState } from "react";
import { DeviceCard } from "./DeviceCard";
import { PingChart } from "./PingChart";

export function BranchCard({ branch }) {
  const { fetchDevicesByBranch, pingData } = useDevicesStore();
  const [devices, setDevices] = useState([]);

  useEffect(() => {
    loadDevices();
  }, [branch.id]);

  const loadDevices = async () => {
    const branchDevices = await fetchDevicesByBranch(branch.id);
    const dashboardDevices = branchDevices.filter(
      (d) => d.is_dashboard_visible,
    );
    setDevices(dashboardDevices);
  };

  // Get router ping data for chart
  const router = devices.find((d) => d.device_type === "Router");
  const routerPing = router ? pingData[router.id] : null;

  return (
    <Card className="glass border-nord-3">
      <CardHeader>
        <CardTitle className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-nord-8 to-nord-9 rounded-lg flex items-center justify-center">
            <Store className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-nord-6">{branch.name}</h3>
            <p className="text-sm text-nord-4">Code: {branch.code}</p>
          </div>
          {routerPing && (
            <div className="ml-auto flex items-center gap-2">
              <Activity className="w-4 h-4 text-nord-8" />
              <span className="text-sm font-medium">
                {routerPing.status === "online"
                  ? `${routerPing.pingTime}ms`
                  : "Offline"}
              </span>
            </div>
          )}
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Ping Chart */}
        {router && (
          <div className="bg-nord-0/50 p-4 rounded-lg">
            <h4 className="text-sm font-medium text-nord-4 mb-4">
              Router Connection Status
            </h4>
            <PingChart deviceId={router.id} />
          </div>
        )}

        {/* Devices Grid */}
        {devices.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-nord-4 mb-4">
              Monitored Devices
            </h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {devices.map((device) => (
                <DeviceCard key={device.id} device={device} />
              ))}
            </div>
          </div>
        )}

        {devices.length === 0 && (
          <div className="text-center py-8 text-nord-4 text-sm">
            No devices configured for dashboard monitoring
          </div>
        )}
      </CardContent>
    </Card>
  );
}

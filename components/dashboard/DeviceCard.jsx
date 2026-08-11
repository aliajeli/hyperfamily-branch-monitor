"use client";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { getPingStatusColor, getStatusColor } from "@/lib/utils";
import { useDevicesStore } from "@/stores/devices.store";
import { motion } from "framer-motion";
import { HardDrive, Router, Server, Smartphone, Tv } from "lucide-react";
import { DeviceContextMenu } from "./DeviceContextMenu";

const deviceIcons = {
  Router: Router,
  Switch: Server,
  iLO: HardDrive,
  Server: Server,
  NVR: Tv,
  "Access Point": Smartphone,
};

export function DeviceCard({ device }) {
  const { pingData } = useDevicesStore();
  const ping = pingData[device.id];

  const Icon = deviceIcons[device.device_type] || Server;
  const status = ping ? getPingStatusColor(ping.pingTime) : "offline";

  return (
    <DeviceContextMenu device={device}>
      <motion.div whileHover={{ scale: 1.05 }} className="cursor-pointer">
        <Card className="p-4 bg-nord-0/50 border-nord-3 hover:border-nord-8 transition-all">
          <div className="flex items-start justify-between mb-2">
            <Icon className="w-5 h-5 text-nord-8" />
            <Badge className={getStatusColor(status)} variant="outline">
              {status}
            </Badge>
          </div>

          <h4 className="font-medium text-nord-6 text-sm truncate">
            {device.name || device.device_type}
          </h4>

          <p className="text-xs text-nord-4 mt-1">{device.ip}</p>

          {ping && ping.status === "online" && (
            <p className="text-xs text-nord-8 mt-2 font-medium">
              {ping.pingTime}ms
            </p>
          )}
        </Card>
      </motion.div>
    </DeviceContextMenu>
  );
}

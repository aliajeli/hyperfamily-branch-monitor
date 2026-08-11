"use client";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useVPNStore } from "@/stores/vpn.store";
import { motion } from "framer-motion";
import { Loader2, Shield } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export function VPNButton() {
  const { status, mode, color, connect, disconnect, subscribeToStatusChanges } =
    useVPNStore();
  const [isConnecting, setIsConnecting] = useState(false);

  useEffect(() => {
    subscribeToStatusChanges();
  }, [subscribeToStatusChanges]);

  const handleConnect = async (selectedMode) => {
    setIsConnecting(true);
    const success = await connect(selectedMode);
    setIsConnecting(false);

    if (success) {
      toast.success(
        `VPN Connected (${selectedMode === "split" ? "Split Tunnel" : "Full"})`,
      );
    } else {
      toast.error("VPN Connection Failed");
    }
  };

  const handleDisconnect = async () => {
    const success = await disconnect();
    if (success) {
      toast.info("VPN Disconnected");
    }
  };

  const getColorClass = () => {
    switch (color) {
      case "green":
        return "bg-nord-14 hover:bg-nord-14/80";
      case "yellow":
        return "bg-nord-13 hover:bg-nord-13/80";
      case "blue":
        return "bg-nord-9 hover:bg-nord-9/80";
      default:
        return "bg-nord-11 hover:bg-nord-11/80";
    }
  };

  const getStatusText = () => {
    if (status === "connected") {
      return mode === "split" ? "Split Tunnel" : "Full VPN";
    }
    if (status === "connecting") return "Connecting...";
    return "Disconnected";
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            "gap-2 transition-all duration-300",
            getColorClass(),
            "text-white",
          )}
          disabled={isConnecting}
        >
          {isConnecting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <motion.div
              animate={status === "connected" ? { scale: [1, 1.2, 1] } : {}}
              transition={{ repeat: Infinity, duration: 2 }}
            >
              <Shield className="w-4 h-4" />
            </motion.div>
          )}
          <span className="text-sm font-medium">{getStatusText()}</span>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>VPN Connection</DropdownMenuLabel>
        <DropdownMenuSeparator />

        {status === "disconnected" || status === "error" ? (
          <>
            <DropdownMenuItem onClick={() => handleConnect("split")}>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-nord-13 rounded-full" />
                <div>
                  <p className="font-medium">Split Tunnel</p>
                  <p className="text-xs text-nord-4">Only app traffic</p>
                </div>
              </div>
            </DropdownMenuItem>

            <DropdownMenuItem onClick={() => handleConnect("full")}>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-nord-14 rounded-full" />
                <div>
                  <p className="font-medium">Full VPN</p>
                  <p className="text-xs text-nord-4">All system traffic</p>
                </div>
              </div>
            </DropdownMenuItem>
          </>
        ) : (
          <DropdownMenuItem onClick={handleDisconnect} className="text-nord-11">
            Disconnect VPN
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

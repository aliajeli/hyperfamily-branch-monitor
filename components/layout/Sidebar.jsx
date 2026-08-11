"use client";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import { motion } from "framer-motion";
import {
  Info,
  LayoutDashboard,
  LogOut,
  Package,
  Server,
  Settings,
  Store,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";

const menuItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
  { icon: Server, label: "Devices", href: "/devices" },
  { icon: Package, label: "Inventory", href: "/inventory" },
  { icon: Settings, label: "Settings", href: "/settings" },
  { icon: Info, label: "About", href: "/about" },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuthStore();

  const handleLogout = () => {
    logout();
    toast.success("Logged out successfully");
    router.push("/login");
  };

  return (
    <motion.aside
      initial={{ x: -300 }}
      animate={{ x: 0 }}
      className="w-64 h-screen bg-nord-0 border-r border-nord-3 flex flex-col"
    >
      {/* Logo */}
      <div className="p-6 flex items-center gap-3">
        <div className="w-10 h-10 bg-gradient-to-br from-nord-8 to-nord-9 rounded-lg flex items-center justify-center">
          <Store className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-nord-6">HyperFamily</h1>
          <p className="text-xs text-nord-4">Branch Monitor</p>
        </div>
      </div>

      <Separator className="bg-nord-3" />

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2">
        {menuItems.map((item, index) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <motion.div
              key={item.href}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Button
                variant={isActive ? "default" : "ghost"}
                className={cn(
                  "w-full justify-start gap-3 transition-all duration-200",
                  isActive
                    ? "bg-gradient-to-r from-nord-8 to-nord-9 text-white shadow-lg"
                    : "text-nord-4 hover:text-nord-6 hover:bg-nord-1",
                )}
                onClick={() => router.push(item.href)}
              >
                <Icon className="w-5 h-5" />
                {item.label}
              </Button>
            </motion.div>
          );
        })}
      </nav>

      <Separator className="bg-nord-3" />

      {/* Logout */}
      <div className="p-4">
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 text-nord-11 hover:text-nord-11 hover:bg-nord-11/10"
          onClick={handleLogout}
        >
          <LogOut className="w-5 h-5" />
          Logout
        </Button>
      </div>
    </motion.aside>
  );
}

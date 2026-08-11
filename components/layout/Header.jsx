"use client";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/stores/auth.store";
import { motion } from "framer-motion";
import { Bell, Search, User } from "lucide-react";
import { VPNButton } from "./VPNButton";

export function Header({ title }) {
  const { user } = useAuthStore();

  return (
    <motion.header
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className="h-16 bg-nord-0 border-b border-nord-3 flex items-center justify-between px-6"
    >
      {/* Title */}
      <div>
        <h2 className="text-xl font-bold text-nord-6">{title}</h2>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-4">
        {/* Search */}
        <div className="relative w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-nord-3" />
          <Input
            placeholder="Search..."
            className="pl-10 bg-nord-1 border-nord-3 focus:border-nord-8"
          />
        </div>

        {/* VPN Button */}
        <VPNButton />

        {/* Notifications */}
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="w-5 h-5 text-nord-4" />
          <span className="absolute top-1 right-1 w-2 h-2 bg-nord-11 rounded-full" />
        </Button>

        {/* User Avatar */}
        <div className="flex items-center gap-3">
          <Avatar className="w-9 h-9 border-2 border-nord-8">
            <AvatarFallback className="bg-gradient-to-br from-nord-8 to-nord-9 text-white">
              {user?.username?.charAt(0).toUpperCase() || "A"}
            </AvatarFallback>
          </Avatar>
          <div className="text-sm">
            <p className="font-medium text-nord-6">
              {user?.username || "Admin"}
            </p>
            <p className="text-xs text-nord-4">Administrator</p>
          </div>
        </div>
      </div>
    </motion.header>
  );
}

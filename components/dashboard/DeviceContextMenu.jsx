"use client";

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { useSettingsStore } from "@/stores/settings.store";
import { Box, Eye, Globe, Monitor, Terminal } from "lucide-react";
import { toast } from "sonner";

export function DeviceContextMenu({ device, children }) {
  const { credentials } = useSettingsStore();

  const handleRDP = async (credential) => {
    try {
      await window.electron.remote.rdp({
        ip: device.ip,
        username: credential.username,
        password: credential.password,
      });
      toast.success(`Connecting to ${device.ip} via RDP`);
    } catch (error) {
      toast.error("RDP connection failed");
    }
  };

  const handleTeamViewer = async () => {
    try {
      const settings = await window.electron.settings.getAll();
      await window.electron.remote.teamviewer({
        id: device.ip,
        password: settings.teamviewer_password,
      });
      toast.success(`Opening TeamViewer to ${device.ip}`);
    } catch (error) {
      toast.error("TeamViewer connection failed");
    }
  };

  const handleWinbox = async (credential) => {
    try {
      await window.electron.remote.winbox({
        ip: device.ip,
        port: device.port,
        username: credential.username,
        password: credential.password,
      });
      toast.success(`Connecting to ${device.ip} via Winbox`);
    } catch (error) {
      toast.error("Winbox connection failed");
    }
  };

  const handleBrowser = async (credential) => {
    try {
      await window.electron.remote.browser({
        ip: device.ip,
        username: credential.username,
        password: credential.password,
        protocol: "https",
      });
      toast.success(`Opening ${device.ip} in browser`);
    } catch (error) {
      toast.error("Failed to open browser");
    }
  };

  const handleTermius = async (credential) => {
    try {
      await window.electron.remote.termius({
        ip: device.ip,
        port: device.connection_port || 22,
        username: credential.username,
        password: credential.password,
      });
      toast.success(`Connecting to ${device.ip} via Termius`);
    } catch (error) {
      toast.error("Termius connection failed");
    }
  };

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>

      <ContextMenuContent className="w-56">
        <ContextMenuSub>
          <ContextMenuSubTrigger>
            <Monitor className="mr-2 h-4 w-4" />
            Remote Desktop
          </ContextMenuSubTrigger>
          <ContextMenuSubContent>
            {credentials.map((cred) => (
              <ContextMenuItem key={cred.id} onClick={() => handleRDP(cred)}>
                {cred.name}
              </ContextMenuItem>
            ))}
          </ContextMenuSubContent>
        </ContextMenuSub>

        <ContextMenuItem onClick={handleTeamViewer}>
          <Eye className="mr-2 h-4 w-4" />
          TeamViewer
        </ContextMenuItem>

        <ContextMenuSeparator />

        <ContextMenuSub>
          <ContextMenuSubTrigger>
            <Box className="mr-2 h-4 w-4" />
            Winbox
          </ContextMenuSubTrigger>
          <ContextMenuSubContent>
            {credentials.map((cred) => (
              <ContextMenuItem key={cred.id} onClick={() => handleWinbox(cred)}>
                {cred.name}
              </ContextMenuItem>
            ))}
          </ContextMenuSubContent>
        </ContextMenuSub>

        <ContextMenuSub>
          <ContextMenuSubTrigger>
            <Globe className="mr-2 h-4 w-4" />
            Open in Browser
          </ContextMenuSubTrigger>
          <ContextMenuSubContent>
            {credentials.map((cred) => (
              <ContextMenuItem
                key={cred.id}
                onClick={() => handleBrowser(cred)}
              >
                {cred.name}
              </ContextMenuItem>
            ))}
          </ContextMenuSubContent>
        </ContextMenuSub>

        <ContextMenuSub>
          <ContextMenuSubTrigger>
            <Terminal className="mr-2 h-4 w-4" />
            Termius SSH
          </ContextMenuSubTrigger>
          <ContextMenuSubContent>
            {credentials.map((cred) => (
              <ContextMenuItem
                key={cred.id}
                onClick={() => handleTermius(cred)}
              >
                {cred.name}
              </ContextMenuItem>
            ))}
          </ContextMenuSubContent>
        </ContextMenuSub>
      </ContextMenuContent>
    </ContextMenu>
  );
}

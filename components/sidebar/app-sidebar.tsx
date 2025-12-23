"use client";

import Image from "next/image";
import {
  BookOpen,
  Bot,
  LifeBuoy,
  Send,
  Settings2,
  SquareTerminal,
  Wifi,
} from "lucide-react";
import type { ComponentProps } from "react";

import { NavMain } from "@/components/sidebar/nav-main";
import { NavUser } from "@/components/sidebar/nav-user";
import { useTheme } from "next-themes";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Badge } from "@/components/ui/badge";
import { useUser } from "@clerk/nextjs";
import {
  aiIcon,
  healthIcon,
  rosbagIcon,
  roscoreIcon,
  visualizationIcon,
  workflowIcon,
  LogoIcon,
  liveDashboardIcon,
} from "../ui/icons";

type AppSidebarProps = ComponentProps<typeof Sidebar> & {};

const sidebarData = {
  navMain: [
    {
      title: "ROS CORE",
      url: "/roscore",
      icon: roscoreIcon,
      isActive: true,
      // items: [
      //   {
      //     title: "Topics",
      //     url: "/roscore",
      //   },
      //   {
      //     title: "Services",
      //     url: "/roscore/services",
      //   },
      //   {
      //     title: "Parameters",
      //     url: "/roscore/params",
      //   },
      // ],
    },
    {
      title: "Visualization",
      url: "#",
      icon: visualizationIcon,
      items: [
        {
          title: "RQT Graph",
          url: "/visualization/rqt-graph",
        },
        {
          title: "Map Viewer",
          url: "/visualization/map",
        },
        {
          title: "3D Vis",
          url: "/visualization/3d",
        },
        {
          title: "Camera Feeds",
          url: "/visualization/image",
        },
        {
          title: "TF Transforms",
          url: "/visualization/tf-tree",
        },
      ],
    },
    {
      title: "Live Dashboard",
      url: "/dashboard/live",
      icon: liveDashboardIcon,
    },
    {
      title: "Mosaic Prototype",
      url: "/dashboard/mosaic",
      icon: liveDashboardIcon,
    },
    {
      title: "ROSBAG",
      url: "#",
      icon: rosbagIcon,
      items: [
        {
          title: "Bag Library",
          url: "/rosbag/bag-library",
        },
        {
          title: "Record",
          url: "/rosbag/record",
        },
        {
          title: "Convert",
          url: "/rosbag/convert",
        },
        {
          title: "Panel Viewer",
          url: "/rosbag/panels",
        },
      ],
    },
    {
      title: "Health & Logs",
      url: "#",
      icon: healthIcon,
      items: [
        {
          title: "Diagnostics",
          url: "/monitoring/diagnostics",
        },
        {
          title: "Logs",
          url: "/monitoring/logs",
        },
        {
          title: "Lifecycle",
          url: "/monitoring/lifecycle",
        },
      ],
    },
    {
      title: "Workflows",
      url: "#",
      icon: workflowIcon,
      items: [
        {
          title: "Data Processing",
          url: "/workflows/data-processing",
        },
        {
          title: "State Machine",
          url: "#",
        },
      ],
    },
    {
      title: "AI Projects",
      url: "#",
      icon: aiIcon,
      items: [
        {
          title: "Projects",
          url: "/projects",
        },
      ],
    },
    // {
    //   title: "Advanced",
    //   url: "#",
    //   icon: Settings2,
    //   items: [
    //     {
    //       title: "Dashboards",
    //       url: "/advanceds",
    //     },
    //     {
    //       title: "Fleet Manager",
    //       url: "#",
    //     },
    //     {
    //       title: "Custom Widgets",
    //       url: "#",
    //     },
    //   ],
    // },
  ],
  navSecondary: [
    {
      title: "Docs",
      url: "/docs",
      icon: BookOpen,
      target: "_blank",
      rel: "noopener noreferrer",
    },
    {
      title: "Support",
      url: "#",
      icon: LifeBuoy,
    },
    {
      title: "Feedback",
      url: "#",
      icon: Send,
    },
  ],
  settings: [
    {
      name: "ROS Connection",
      url: "/ros-settings/ros-connection",
      icon: Wifi,
    },
  ],
};

export function AppSidebar() {
  const { isSignedIn, user, isLoaded } = useUser();
  const { resolvedTheme } = useTheme();

  const sidebarUser = {
    name: user?.username || "",
    email: user?.emailAddresses[0].emailAddress || "",
    avatar: user?.imageUrl || "",
  };

  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <a href="#" className="flex items-center gap-1">
                <div className="text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg relative">
                  <LogoIcon
                    fill={resolvedTheme === "dark" ? "white" : "#3D3D3D"}
                    className="size-6"
                  />
                </div>
                <div className="flex flex-1 items-center gap-2 text-left text-xl leading-tight">
                  <span className="truncate font-medium">ROSUI</span>
                </div>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={sidebarData.navMain} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser currentUser={sidebarUser} />
      </SidebarFooter>
    </Sidebar>
  );
}

"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, CheckCircle2, AlertCircle, Clock } from "lucide-react";
import type { SubTopicStatus } from "@/lib/agent/types";

interface SubTopicCardProps {
  id: string;
  title: string;
  status: SubTopicStatus;
  message?: string;
}

const statusConfig: Record<
  SubTopicStatus,
  { icon: typeof Clock; color: string; label: string }
> = {
  pending: { icon: Clock, color: "bg-gray-100 dark:bg-gray-800", label: "Pending" },
  started: {
    icon: Loader2,
    color: "bg-blue-100 dark:bg-blue-900",
    label: "Starting",
  },
  researching: {
    icon: Loader2,
    color: "bg-yellow-100 dark:bg-yellow-900",
    label: "Researching",
  },
  completed: {
    icon: CheckCircle2,
    color: "bg-green-100 dark:bg-green-900",
    label: "Complete",
  },
  error: {
    icon: AlertCircle,
    color: "bg-red-100 dark:bg-red-900",
    label: "Error",
  },
};

export function SubTopicCard({ title, status, message }: SubTopicCardProps) {
  const config = statusConfig[status];
  const Icon = config.icon;
  const isAnimated = status === "started" || status === "researching";

  return (
    <Card className={`${config.color} transition-colors duration-300`}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium line-clamp-2">
            {title}
          </CardTitle>
          <Icon
            className={`h-4 w-4 flex-shrink-0 ${isAnimated ? "animate-spin" : ""}`}
          />
        </div>
      </CardHeader>
      <CardContent>
        <Badge variant="outline">{config.label}</Badge>
        {message && (
          <p className="mt-2 text-xs text-muted-foreground line-clamp-2">
            {message}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

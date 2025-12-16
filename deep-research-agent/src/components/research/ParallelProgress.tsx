"use client";

import { Progress } from "@/components/ui/progress";
import { SubTopicCard } from "./SubTopicCard";
import type { SubTopicProgress } from "@/lib/agent/types";

interface ParallelProgressProps {
  subTopics: SubTopicProgress[];
  phase: string;
}

export function ParallelProgress({ subTopics, phase }: ParallelProgressProps) {
  const completed = subTopics.filter((s) => s.status === "completed").length;
  const total = subTopics.length;
  const progressPercent = total > 0 ? (completed / total) * 100 : 0;

  const getPhaseMessage = () => {
    switch (phase) {
      case "decomposing":
        return "Analyzing topic and identifying sub-topics...";
      case "researching":
        return "Researching sub-topics in parallel...";
      case "synthesizing":
        return "Synthesizing findings into final report...";
      case "beautifying":
        return "Formatting report for publication...";
      default:
        return "";
    }
  };

  return (
    <div className="space-y-6 w-full max-w-4xl mx-auto">
      <div className="text-center">
        <p className="text-sm text-muted-foreground mb-2">{getPhaseMessage()}</p>
        {subTopics.length > 0 && (
          <div className="flex items-center gap-4 justify-center">
            <Progress value={progressPercent} className="w-64" />
            <span className="text-sm text-muted-foreground">
              {completed} / {total} complete
            </span>
          </div>
        )}
      </div>

      {subTopics.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {subTopics.map((subTopic) => (
            <SubTopicCard key={subTopic.id} {...subTopic} />
          ))}
        </div>
      )}
    </div>
  );
}

"use client";

import { useResearchSession } from "@/lib/hooks/useResearchSession";
import { ResearchForm } from "@/components/research/ResearchForm";
import { ParallelProgress } from "@/components/research/ParallelProgress";
import { ResearchReport } from "@/components/research/ResearchReport";
import { Button } from "@/components/ui/button";
import { AlertCircle, RotateCcw } from "lucide-react";

export default function Home() {
  const {
    topic,
    phase,
    subTopics,
    report,
    error,
    isLoading,
    startResearch,
    reset,
  } = useResearchSession();

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto py-8 px-4">
        <header className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2">Deep Research Agent</h1>
          <p className="text-muted-foreground">
            AI-powered parallel research with real-time progress tracking
          </p>
        </header>

        <main className="space-y-8">
          {/* Show form when idle or error */}
          {(phase === "idle" || phase === "error") && (
            <ResearchForm onSubmit={startResearch} isLoading={isLoading} />
          )}

          {/* Show error message */}
          {phase === "error" && error && (
            <div className="max-w-2xl mx-auto p-4 bg-red-100 dark:bg-red-900 rounded-lg flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-300" />
              <div className="flex-1">
                <p className="font-medium text-red-800 dark:text-red-200">
                  Research Failed
                </p>
                <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
              </div>
              <Button variant="outline" size="sm" onClick={reset}>
                <RotateCcw className="h-4 w-4 mr-2" />
                Try Again
              </Button>
            </div>
          )}

          {/* Show progress during research */}
          {isLoading && (
            <div className="space-y-4">
              <div className="text-center">
                <h2 className="text-xl font-semibold mb-2">
                  Researching: {topic}
                </h2>
              </div>
              <ParallelProgress subTopics={subTopics} phase={phase} />
            </div>
          )}

          {/* Show report when complete */}
          {phase === "complete" && report && (
            <div className="space-y-4">
              <div className="flex justify-center">
                <Button variant="outline" onClick={reset}>
                  <RotateCcw className="h-4 w-4 mr-2" />
                  New Research
                </Button>
              </div>
              <ResearchReport report={report} />
            </div>
          )}
        </main>

        <footer className="text-center mt-12 text-sm text-muted-foreground">
          <p>
            Powered by Claude Agent SDK and Exa Search
          </p>
        </footer>
      </div>
    </div>
  );
}

"use client";

import { useState, useCallback } from "react";
import type {
  ResearchPhase,
  SubTopicProgress,
  ResearchReport,
  SSEEvent,
  SubTopic,
} from "@/lib/agent/types";

interface ResearchState {
  topic: string;
  phase: ResearchPhase;
  subTopics: SubTopicProgress[];
  report: ResearchReport | null;
  error: string | null;
}

export function useResearchSession() {
  const [state, setState] = useState<ResearchState>({
    topic: "",
    phase: "idle",
    subTopics: [],
    report: null,
    error: null,
  });

  const processEvent = useCallback((event: SSEEvent) => {
    switch (event.phase) {
      case "decomposing":
        setState((prev) => ({ ...prev, phase: "decomposing" }));
        break;

      case "subtopics":
        if (event.subTopics) {
          setState((prev) => ({
            ...prev,
            subTopics: event.subTopics!.map((st: SubTopic) => ({
              id: st.id,
              title: st.title,
              status: "pending" as const,
            })),
          }));
        }
        break;

      case "researching":
        setState((prev) => ({ ...prev, phase: "researching" }));
        break;

      case "progress":
        if (event.subTopicId && event.status) {
          setState((prev) => ({
            ...prev,
            subTopics: prev.subTopics.map((st) =>
              st.id === event.subTopicId
                ? { ...st, status: event.status!, message: event.message }
                : st
            ),
          }));
        }
        break;

      case "synthesizing":
        setState((prev) => ({ ...prev, phase: "synthesizing" }));
        break;

      case "beautifying":
        setState((prev) => ({ ...prev, phase: "beautifying" }));
        break;

      case "complete":
        if (event.report) {
          setState((prev) => ({
            ...prev,
            phase: "complete",
            report: event.report!,
          }));
        }
        break;

      case "error":
        setState((prev) => ({
          ...prev,
          phase: "error",
          error: event.error || "Unknown error occurred",
        }));
        break;
    }
  }, []);

  const startResearch = useCallback(async (topic: string) => {
    setState({
      topic,
      phase: "decomposing",
      subTopics: [],
      report: null,
      error: null,
    });

    try {
      const response = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        throw new Error("No response body");
      }

      // Buffer to handle partial chunks
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        // Append new chunk to buffer
        buffer += decoder.decode(value, { stream: true });

        // Process complete lines from buffer
        const lines = buffer.split("\n");

        // Keep the last potentially incomplete line in the buffer
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;

          const data = line.slice(6).trim();
          if (!data || data === "[DONE]") continue;

          try {
            const event: SSEEvent = JSON.parse(data);
            processEvent(event);
          } catch (e) {
            // If JSON parse fails, it might be a partial message
            // Log but don't crash
            console.warn("Skipping malformed SSE data:", data.substring(0, 100));
          }
        }
      }

      // Process any remaining data in buffer
      if (buffer.startsWith("data: ")) {
        const data = buffer.slice(6).trim();
        if (data && data !== "[DONE]") {
          try {
            const event: SSEEvent = JSON.parse(data);
            processEvent(event);
          } catch (e) {
            console.warn("Failed to parse final buffer:", e);
          }
        }
      }
    } catch (error) {
      setState((prev) => ({
        ...prev,
        phase: "error",
        error: error instanceof Error ? error.message : String(error),
      }));
    }
  }, [processEvent]);

  const reset = useCallback(() => {
    setState({
      topic: "",
      phase: "idle",
      subTopics: [],
      report: null,
      error: null,
    });
  }, []);

  const isLoading = ["decomposing", "researching", "synthesizing", "beautifying"].includes(
    state.phase
  );

  return {
    ...state,
    isLoading,
    startResearch,
    reset,
  };
}

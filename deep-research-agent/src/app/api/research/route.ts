import { NextRequest } from "next/server";
import {
  decomposeResearchTopic,
  runParallelResearch,
  synthesizeReport,
  beautifyReport,
} from "@/lib/agent/orchestrator";
import type { SubTopicStatus, SSEEvent } from "@/lib/agent/types";

export const runtime = "nodejs";
export const maxDuration = 300; // 5 minutes for long research

function sendEvent(
  controller: ReadableStreamDefaultController,
  encoder: TextEncoder,
  event: SSEEvent
) {
  controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
}

export async function POST(request: NextRequest) {
  const { topic } = await request.json();

  if (!topic || typeof topic !== "string") {
    return new Response(JSON.stringify({ error: "Topic is required" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      try {
        // Phase 1: Decompose topic into sub-topics
        sendEvent(controller, encoder, {
          phase: "decomposing",
          message: "Analyzing topic and identifying sub-topics...",
        });

        const decomposition = await decomposeResearchTopic(topic);

        // Send sub-topics to client
        sendEvent(controller, encoder, {
          phase: "subtopics",
          subTopics: decomposition.subTopics,
          message: `Identified ${decomposition.subTopics.length} sub-topics`,
        });

        // Phase 2: Run parallel research
        sendEvent(controller, encoder, {
          phase: "researching",
          message: "Starting parallel research agents...",
        });

        const results = await runParallelResearch(
          decomposition.subTopics,
          (subTopicId: string, status: SubTopicStatus, message?: string) => {
            sendEvent(controller, encoder, {
              phase: "progress",
              subTopicId,
              status,
              message,
            });
          }
        );

        // Phase 3: Synthesize final report
        sendEvent(controller, encoder, {
          phase: "synthesizing",
          message: "Synthesizing research into final report...",
        });

        const report = await synthesizeReport(topic, results);

        // Phase 4: Beautify the report
        sendEvent(controller, encoder, {
          phase: "beautifying",
          message: "Formatting report for publication...",
        });

        const beautifiedMarkdown = await beautifyReport(report);
        report.beautifiedMarkdown = beautifiedMarkdown;

        // Send final report
        sendEvent(controller, encoder, {
          phase: "complete",
          report,
          message: "Research complete!",
        });

        // Signal end of stream
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      } catch (error) {
        console.error("Research error:", error);
        sendEvent(controller, encoder, {
          phase: "error",
          error: error instanceof Error ? error.message : String(error),
        });
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}

import { query } from "@anthropic-ai/claude-agent-sdk";
import { exaSearchTools } from "./tools";
import { ORCHESTRATOR_PROMPT, SUB_AGENT_PROMPT, BEAUTIFIER_PROMPT } from "./prompts";
import type { SubTopic, TopicDecomposition, ResearchResult, ResearchReport, SubTopicStatus } from "./types";

export type ProgressCallback = (
  subTopicId: string,
  status: SubTopicStatus,
  message?: string
) => void;

/**
 * Decompose a research topic into sub-topics using the orchestrator agent
 */
export async function decomposeResearchTopic(topic: string): Promise<TopicDecomposition> {
  let result: TopicDecomposition | null = null;

  for await (const message of query({
    prompt: `Analyze and decompose this research topic into 3-5 distinct sub-topics: "${topic}"`,
    options: {
      systemPrompt: ORCHESTRATOR_PROMPT,
      permissionMode: "bypassPermissions",
      model: "claude-sonnet-4-5"
    }
  })) {
    // Look for the result message
    if (message.type === "result" && message.subtype === "success") {
      try {
        // Extract JSON from the result
        const resultText = typeof message.result === "string" ? message.result : JSON.stringify(message.result);
        const jsonMatch = resultText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          result = JSON.parse(jsonMatch[0]) as TopicDecomposition;
        }
      } catch (e) {
        console.error("Failed to parse orchestrator result:", e);
      }
    }

    // Also check assistant messages for JSON output
    if (message.type === "assistant" && message.message) {
      const content = message.message.content;
      if (Array.isArray(content)) {
        for (const block of content) {
          if (block.type === "text") {
            const jsonMatch = block.text.match(/\{[\s\S]*"subTopics"[\s\S]*\}/);
            if (jsonMatch) {
              try {
                result = JSON.parse(jsonMatch[0]) as TopicDecomposition;
              } catch (e) {
                // Continue looking
              }
            }
          }
        }
      }
    }
  }

  if (!result) {
    throw new Error("Failed to decompose research topic");
  }

  return result;
}

/**
 * Research a single sub-topic using a sub-agent with Exa search
 */
async function researchSubTopic(
  subTopic: SubTopic,
  onProgress: ProgressCallback
): Promise<ResearchResult> {
  onProgress(subTopic.id, "started", `Beginning research on: ${subTopic.title}`);

  let result: ResearchResult | null = null;

  try {
    for await (const message of query({
      prompt: `Research this topic thoroughly:

Topic: "${subTopic.title}"

Research Question: ${subTopic.researchQuestion}

Key Aspects to Investigate:
${subTopic.keyAspects.map(a => `- ${a}`).join("\n")}

Use the Exa search tools to find and analyze relevant sources. Search multiple times if needed to cover all aspects. Read the full content of the most promising sources.`,
      options: {
        systemPrompt: SUB_AGENT_PROMPT,
        mcpServers: {
          "exa-search": exaSearchTools
        },
        allowedTools: [
          "mcp__exa-search__search",
          "mcp__exa-search__get_contents",
          "mcp__exa-search__find_similar"
        ],
        permissionMode: "bypassPermissions",
        model: "claude-sonnet-4-5"
      }
    })) {
      // Update progress during research
      if (message.type === "assistant") {
        onProgress(subTopic.id, "researching", "Analyzing sources...");
      }

      // Capture result
      if (message.type === "result" && message.subtype === "success") {
        try {
          const resultText = typeof message.result === "string" ? message.result : JSON.stringify(message.result);
          const jsonMatch = resultText.match(/\{[\s\S]*"subTopicId"[\s\S]*\}/);
          if (jsonMatch) {
            result = JSON.parse(jsonMatch[0]) as ResearchResult;
          }
        } catch (e) {
          console.error("Failed to parse sub-agent result:", e);
        }
      }

      // Also check assistant messages
      if (message.type === "assistant" && message.message) {
        const content = message.message.content;
        if (Array.isArray(content)) {
          for (const block of content) {
            if (block.type === "text") {
              const jsonMatch = block.text.match(/\{[\s\S]*"subTopicId"[\s\S]*\}/);
              if (jsonMatch) {
                try {
                  result = JSON.parse(jsonMatch[0]) as ResearchResult;
                } catch (e) {
                  // Continue looking
                }
              }
            }
          }
        }
      }
    }

    if (result) {
      onProgress(subTopic.id, "completed", "Research complete");
      return result;
    }

    // If we didn't get structured output, create a basic result
    onProgress(subTopic.id, "completed", "Research complete (unstructured)");
    return {
      subTopicId: subTopic.id,
      title: subTopic.title,
      summary: "Research completed but results were not in expected format.",
      keyFindings: [],
      detailedAnalysis: "",
      citations: []
    };

  } catch (error) {
    onProgress(subTopic.id, "error", `Error: ${error}`);
    throw error;
  }
}

/**
 * Run parallel research on all sub-topics
 */
export async function runParallelResearch(
  subTopics: SubTopic[],
  onProgress: ProgressCallback
): Promise<ResearchResult[]> {
  // Launch all sub-agent research in parallel
  const researchPromises = subTopics.map(subTopic =>
    researchSubTopic(subTopic, onProgress)
  );

  // Wait for all to complete (or fail)
  const results = await Promise.allSettled(researchPromises);

  // Extract successful results and log failures
  const successfulResults: ResearchResult[] = [];

  results.forEach((result, index) => {
    if (result.status === "fulfilled") {
      successfulResults.push(result.value);
    } else {
      console.error(`Sub-agent ${subTopics[index].id} failed:`, result.reason);
      // Create a placeholder for failed research
      successfulResults.push({
        subTopicId: subTopics[index].id,
        title: subTopics[index].title,
        summary: "Research failed for this sub-topic.",
        keyFindings: [],
        detailedAnalysis: "",
        citations: []
      });
    }
  });

  return successfulResults;
}

/**
 * Synthesize all research results into a final report
 */
export async function synthesizeReport(
  mainTopic: string,
  results: ResearchResult[]
): Promise<ResearchReport> {
  // Combine all citations
  const allCitations = results.flatMap(r => r.citations);

  // Create sections from results
  const sections = results.map(r => ({
    title: r.title,
    content: `${r.summary}\n\n${r.detailedAnalysis}\n\n### Key Findings\n\n${r.keyFindings.map(f => `- **${f.finding}** ([Source](${f.sourceUrl}))`).join("\n")}`,
    citations: r.citations
  }));

  // Generate executive summary
  const summaries = results.map(r => `**${r.title}**: ${r.summary}`).join("\n\n");

  const executiveSummary = `# Research Report: ${mainTopic}

## Overview

This comprehensive research report synthesizes findings across ${results.length} key areas related to "${mainTopic}".

## Summary of Findings

${summaries}`;

  return {
    title: `Research Report: ${mainTopic}`,
    executiveSummary,
    sections,
    allCitations
  };
}

/**
 * Beautify the report using the formatter agent
 */
export async function beautifyReport(
  report: ResearchReport
): Promise<string> {
  // Create a raw markdown version of the report for the beautifier
  const rawMarkdown = `
${report.executiveSummary}

---

${report.sections.map((section, index) => `
## ${index + 1}. ${section.title}

${section.content}
`).join("\n")}

---

## References

${report.allCitations.map((citation, index) =>
  `${index + 1}. [${citation.title}](${citation.url})${citation.author && citation.author !== "Unknown" ? ` - ${citation.author}` : ""}`
).join("\n")}
`.trim();

  let beautifiedContent: string = rawMarkdown;

  try {
    for await (const message of query({
      prompt: `Transform this research report into a beautiful, publication-ready document following professional formatting standards:

---
${rawMarkdown}
---

Apply proper YAML frontmatter, clear heading hierarchy, strategic formatting (tables, blockquotes, lists), visual rhythm with proper spacing, and professional conventions. Preserve all factual content and citations.`,
      options: {
        systemPrompt: BEAUTIFIER_PROMPT,
        permissionMode: "bypassPermissions",
        model: "claude-sonnet-4-5"
      }
    })) {
      // Look for JSON result with beautifiedReport
      if (message.type === "result" && message.subtype === "success") {
        try {
          const resultText = typeof message.result === "string" ? message.result : JSON.stringify(message.result);
          const jsonMatch = resultText.match(/\{[\s\S]*"beautifiedReport"[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            if (parsed.beautifiedReport) {
              beautifiedContent = parsed.beautifiedReport;
            }
          }
        } catch (e) {
          console.error("Failed to parse beautifier result:", e);
        }
      }

      // Also check assistant messages
      if (message.type === "assistant" && message.message) {
        const content = message.message.content;
        if (Array.isArray(content)) {
          for (const block of content) {
            if (block.type === "text") {
              // Try to find JSON with beautifiedReport
              const jsonMatch = block.text.match(/\{[\s\S]*"beautifiedReport"[\s\S]*\}/);
              if (jsonMatch) {
                try {
                  const parsed = JSON.parse(jsonMatch[0]);
                  if (parsed.beautifiedReport) {
                    beautifiedContent = parsed.beautifiedReport;
                  }
                } catch (e) {
                  // If no JSON, check if the text itself is the formatted markdown
                  // Look for YAML frontmatter as indicator
                  if (block.text.includes("---\ntitle:") || block.text.includes("---\r\ntitle:")) {
                    beautifiedContent = block.text;
                  }
                }
              } else if (block.text.startsWith("---\n") && block.text.includes("title:")) {
                // Direct markdown output with frontmatter
                beautifiedContent = block.text;
              }
            }
          }
        }
      }
    }
  } catch (error) {
    console.error("Beautification failed, using raw report:", error);
    // Return raw markdown if beautification fails
  }

  return beautifiedContent;
}

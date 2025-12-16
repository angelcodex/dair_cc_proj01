"use client";

import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ReportExport } from "./ReportExport";
import ReactMarkdown from "react-markdown";
import type { ResearchReport as ResearchReportType } from "@/lib/agent/types";

interface ResearchReportProps {
  report: ResearchReportType;
}

export function ResearchReport({ report }: ResearchReportProps) {
  const hasBeautified = !!report.beautifiedMarkdown;

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <CardTitle className="text-xl">{report.title}</CardTitle>
          {hasBeautified && (
            <Badge variant="secondary" className="text-xs">
              Professionally Formatted
            </Badge>
          )}
        </div>
        <ReportExport report={report} />
      </CardHeader>
      <CardContent>
        <Tabs defaultValue={hasBeautified ? "beautified" : "report"}>
          <TabsList className="mb-4">
            {hasBeautified && (
              <TabsTrigger value="beautified">Publication Ready</TabsTrigger>
            )}
            <TabsTrigger value="report">Full Report</TabsTrigger>
            <TabsTrigger value="summary">Executive Summary</TabsTrigger>
            <TabsTrigger value="citations">
              Citations ({report.allCitations.length})
            </TabsTrigger>
          </TabsList>

          {hasBeautified && (
            <TabsContent value="beautified" className="prose prose-sm max-w-none dark:prose-invert">
              <ReactMarkdown>{report.beautifiedMarkdown!}</ReactMarkdown>
            </TabsContent>
          )}

          <TabsContent value="report" className="prose prose-sm max-w-none dark:prose-invert">
            <div className="space-y-8">
              <section>
                <ReactMarkdown>{report.executiveSummary}</ReactMarkdown>
              </section>

              <hr />

              {report.sections.map((section, index) => (
                <section key={index}>
                  <h2 className="text-xl font-semibold mb-4">
                    {index + 1}. {section.title}
                  </h2>
                  <ReactMarkdown>{section.content}</ReactMarkdown>
                </section>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="summary" className="prose prose-sm max-w-none dark:prose-invert">
            <ReactMarkdown>{report.executiveSummary}</ReactMarkdown>
          </TabsContent>

          <TabsContent value="citations">
            <div className="space-y-2">
              {report.allCitations.length === 0 ? (
                <p className="text-muted-foreground">No citations available.</p>
              ) : (
                <ul className="space-y-2">
                  {report.allCitations.map((citation, index) => (
                    <li key={index} className="text-sm">
                      <a
                        href={citation.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline dark:text-blue-400"
                      >
                        {citation.title || citation.url}
                      </a>
                      {citation.author && citation.author !== "Unknown" && (
                        <span className="text-muted-foreground">
                          {" "}
                          - {citation.author}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

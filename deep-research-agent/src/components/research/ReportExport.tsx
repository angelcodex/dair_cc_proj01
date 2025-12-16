"use client";

import { Button } from "@/components/ui/button";
import { Download, Printer } from "lucide-react";
import { downloadMarkdown, printToPDF } from "@/lib/utils/markdown";
import type { ResearchReport } from "@/lib/agent/types";

interface ReportExportProps {
  report: ResearchReport;
}

export function ReportExport({ report }: ReportExportProps) {
  return (
    <div className="flex gap-2">
      <Button variant="outline" size="sm" onClick={() => downloadMarkdown(report)}>
        <Download className="h-4 w-4 mr-2" />
        Markdown
      </Button>
      <Button variant="outline" size="sm" onClick={() => printToPDF(report)}>
        <Printer className="h-4 w-4 mr-2" />
        PDF
      </Button>
    </div>
  );
}

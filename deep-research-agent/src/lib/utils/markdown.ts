import type { ResearchReport } from "@/lib/agent/types";

export function reportToMarkdown(report: ResearchReport): string {
  // Use beautified markdown if available
  if (report.beautifiedMarkdown) {
    return report.beautifiedMarkdown;
  }

  // Fall back to generating markdown from report structure
  let markdown = `# ${report.title}\n\n`;
  markdown += `## Executive Summary\n\n${report.executiveSummary}\n\n`;
  markdown += `---\n\n`;

  report.sections.forEach((section, index) => {
    markdown += `## ${index + 1}. ${section.title}\n\n`;
    markdown += `${section.content}\n\n`;
  });

  markdown += `---\n\n`;
  markdown += `## References\n\n`;
  report.allCitations.forEach((citation, index) => {
    markdown += `${index + 1}. [${citation.title}](${citation.url})`;
    if (citation.author && citation.author !== "Unknown") {
      markdown += ` - ${citation.author}`;
    }
    markdown += "\n";
  });

  return markdown;
}

export function downloadMarkdown(report: ResearchReport): void {
  const markdown = reportToMarkdown(report);
  const blob = new Blob([markdown], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${report.title.replace(/[^a-z0-9]/gi, "_")}.md`;
  a.click();
  URL.revokeObjectURL(url);
}

export function printToPDF(report: ResearchReport): void {
  const markdown = reportToMarkdown(report);
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    alert("Please allow popups to export PDF");
    return;
  }

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>${report.title}</title>
        <style>
          body {
            font-family: Georgia, 'Times New Roman', serif;
            max-width: 800px;
            margin: 0 auto;
            padding: 40px;
            line-height: 1.6;
            color: #333;
          }
          h1 {
            font-size: 28px;
            margin-bottom: 24px;
            border-bottom: 2px solid #333;
            padding-bottom: 10px;
          }
          h2 {
            font-size: 22px;
            margin-top: 32px;
            margin-bottom: 16px;
            color: #444;
          }
          h3 {
            font-size: 18px;
            margin-top: 24px;
            margin-bottom: 12px;
          }
          p { margin-bottom: 12px; }
          ul, ol { margin-bottom: 12px; padding-left: 24px; }
          li { margin-bottom: 6px; }
          a { color: #2563eb; text-decoration: none; }
          a:hover { text-decoration: underline; }
          hr {
            border: none;
            border-top: 1px solid #ddd;
            margin: 32px 0;
          }
          blockquote {
            border-left: 4px solid #ddd;
            padding-left: 16px;
            margin: 16px 0;
            color: #666;
          }
          code {
            background: #f5f5f5;
            padding: 2px 6px;
            border-radius: 4px;
            font-size: 14px;
          }
          @media print {
            body { padding: 20px; }
            a { color: #000; }
          }
        </style>
        <script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js"><\/script>
      </head>
      <body>
        <div id="content"></div>
        <script>
          document.getElementById('content').innerHTML = marked.parse(\`${markdown.replace(/`/g, "\\`").replace(/\$/g, "\\$")}\`);
          setTimeout(() => window.print(), 500);
        <\/script>
      </body>
    </html>
  `);
  printWindow.document.close();
}

export interface SubTopic {
  id: string;
  title: string;
  researchQuestion: string;
  keyAspects: string[];
}

export interface TopicDecomposition {
  mainTopic: string;
  subTopics: SubTopic[];
}

export interface KeyFinding {
  finding: string;
  sourceUrl: string;
  sourceTitle: string;
}

export interface Citation {
  url: string;
  title: string;
  author: string;
  relevance?: string;
}

export interface ResearchResult {
  subTopicId: string;
  title: string;
  summary: string;
  keyFindings: KeyFinding[];
  detailedAnalysis: string;
  citations: Citation[];
}

export interface ResearchReport {
  title: string;
  executiveSummary: string;
  sections: {
    title: string;
    content: string;
    citations: Citation[];
  }[];
  allCitations: Citation[];
  beautifiedMarkdown?: string;
}

export type ResearchPhase =
  | "idle"
  | "decomposing"
  | "researching"
  | "synthesizing"
  | "beautifying"
  | "complete"
  | "error";

export type SubTopicStatus =
  | "pending"
  | "started"
  | "researching"
  | "completed"
  | "error";

export interface SubTopicProgress {
  id: string;
  title: string;
  status: SubTopicStatus;
  message?: string;
}

export interface ResearchState {
  sessionId: string | null;
  topic: string;
  phase: ResearchPhase;
  subTopics: SubTopicProgress[];
  report: ResearchReport | null;
  error: string | null;
}

// SSE Event types
export interface SSEEvent {
  phase: string;
  message?: string;
  subTopics?: SubTopic[];
  subTopicId?: string;
  status?: SubTopicStatus;
  report?: ResearchReport;
  error?: string;
}

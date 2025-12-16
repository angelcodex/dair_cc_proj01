"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Search } from "lucide-react";

interface ResearchFormProps {
  onSubmit: (topic: string) => void;
  isLoading: boolean;
}

export function ResearchForm({ onSubmit, isLoading }: ResearchFormProps) {
  const [topic, setTopic] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (topic.trim()) {
      onSubmit(topic.trim());
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Search className="h-6 w-6" />
          Deep Research Agent
        </CardTitle>
        <CardDescription>
          Enter a research topic and our AI agents will perform comprehensive
          parallel research, synthesizing findings from multiple sources.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex gap-4">
          <Input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Enter your research topic..."
            disabled={isLoading}
            className="flex-1"
          />
          <Button type="submit" disabled={isLoading || !topic.trim()}>
            {isLoading ? "Researching..." : "Start Research"}
          </Button>
        </form>
        <p className="mt-4 text-sm text-muted-foreground">
          Examples: &quot;Impact of AI on healthcare&quot;, &quot;Sustainable energy
          solutions&quot;, &quot;Future of remote work&quot;
        </p>
      </CardContent>
    </Card>
  );
}

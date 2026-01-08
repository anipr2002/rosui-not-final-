import { firecrawl } from "@/lib/firecrawl/firecrawl";
import { inngest } from "./client";
import { google } from "@ai-sdk/google";
import { generateText } from "ai";

const URL_REGEX = /https?:\/\/[^\s]+/g;

export const demoGenerateText = inngest.createFunction(
  { id: "demo-generate-text" },
  { event: "demo/generate-text" },
  async ({ event, step }) => {
    const { prompt } = event.data as { prompt: string };

    const urls = (await step.run("extract-urls", async () => {
      return (prompt.match(URL_REGEX) ?? []) as string[];
    })) as string[];

    const scrapedContent = await step.run("scrape-urls", async () => {
      const results = await Promise.all(
        urls.map(async (url) => {
          const result = await firecrawl.scrape(url, {
            formats: ["markdown"],
          });

          return result.markdown ?? null;
        })
      );
      return results.filter(Boolean).join("\n\n");
    });

    const finalPrompt = scrapedContent
      ? `Context:\n${scrapedContent}\n\nQuestion: ${prompt}`
      : prompt;

    await step.run("generate-text", async () => {
      const response = await generateText({
        model: google("gemini-2.5-flash"),
        prompt: finalPrompt,
      });
      return { text: response.text };
    });
  }
);

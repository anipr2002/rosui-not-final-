import ky, { HTTPError } from "ky";
import { z } from "zod";
import { toast } from "sonner";

const suggestionRequestSchema = z.object({
  fileName: z.string(),
  code: z.string(),
  currentLine: z.string(),
  previousLines: z.string(),
  textBeforeCursor: z.string(),
  textAfterCursor: z.string(),
  nextLines: z.string(),
  lineNumber: z.number(),
});

const suggestionResponseSchema = z.object({
  suggestion: z.string(),
});

type SuggestionRequest = z.infer<typeof suggestionRequestSchema>;
type SuggestionResponse = z.infer<typeof suggestionResponseSchema>;

export const fetcher = async (
  payload: SuggestionRequest,
  signal: AbortSignal
): Promise<string | null> => {
  try {
    const validatedPayload = suggestionRequestSchema.parse(payload);

    const response = await ky
      .post("/api/suggestion", {
        json: validatedPayload,
        signal,
        timeout: 10_000,
        retry: 0,
      })
      .json<SuggestionResponse>();

    const validatedResponse = suggestionResponseSchema.parse(response);

    return validatedResponse.suggestion || null;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return null;
    }

    // Handle HTTP errors from ky
    if (error instanceof HTTPError) {
      const status = error.response.status;
      const statusText = error.response.statusText;

      // Try to get error message from response body
      let errorMessage = "";
      try {
        const clonedResponse = error.response.clone();
        const errorBody = await clonedResponse.json();
        errorMessage = errorBody.error || error.message;
      } catch {
        errorMessage = error.message;
      }

      console.error("Suggestion API error:", {
        status,
        statusText,
        message: errorMessage,
      });

      if (status === 403) {
        toast.error("Unauthorized: Please sign in to use AI suggestions");
      } else if (status === 400) {
        toast.error(`Invalid request: ${errorMessage || "Missing required information"}`);
      } else if (status === 429) {
        toast.error("Rate limit exceeded: Please try again later");
      } else if (status === 500) {
        toast.error(`Server error: ${errorMessage || "Failed to generate AI suggestion"}`);
      } else {
        toast.error(`Failed to fetch AI completion: ${errorMessage || statusText || "Unknown error"}`);
      }
    } else {
      toast.error("Failed to fetch AI completion");
      console.error("Suggestion API error:", error);
    }

    return null;
  }
};

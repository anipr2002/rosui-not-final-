import { serve } from "inngest/next";
import { inngest } from "../../../inngest/client";
import { processMessage } from "@/components/ai-project/converstations/inngest/process-message";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    processMessage, // <-- This is where you'll always add all your functions
  ],
});

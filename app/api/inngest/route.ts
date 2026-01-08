import { serve } from "inngest/next";
import { inngest } from "../../../inngest/client";
import { demoGenerateText } from "../../../inngest/functions";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    demoGenerateText, // <-- This is where you'll always add all your functions
  ],
});

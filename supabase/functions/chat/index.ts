// // // Follow this setup guide to integrate the Deno language server with your editor:
// // // https://deno.land/manual/getting_started/setup_your_environment
// // // This enables autocomplete, go to definition, etc.

// // // Setup type definitions for built-in Supabase Runtime APIs
// // import "@supabase/functions-js/edge-runtime.d.ts";
// // import { withSupabase } from "@supabase/server";

// // console.log("Hello from Functions!");

// // // This endpoint uses 'publishable' | 'secret' access, apiKey is required.
// // // Use publishable for Client-facing, key-validated endpoints
// // // Use secret for Server-to-server, internal calls
// // export default {
// //   fetch: withSupabase({ auth: ["publishable", "secret"] }, async (req, ctx) => {
// //     // Called by another service with a secret key
// //     // ctx.supabaseAdmin bypasses RLS — use for privileged operations
// //     /*
// //     if (ctx.authMode === "secret") {
// //       const { user_id } = await req.json();
// //       const { data } = await ctx.supabaseAdmin.auth.admin.getUserById(user_id);

// //       return Response.json({
// //         email: data?.user?.email,
// //       });
// //     }
// //     */

// //     const { name } = await req.json();

// //     return Response.json({
// //       message: `Hello ${name}!`,
// //     });
// //   }),
// // };

// // /* To invoke locally:

// //   1. Run `supabase start` (see: https://supabase.com/docs/reference/cli/supabase-start)
// //   2. Make an HTTP request:

// //   curl -i --location --request POST 'http://127.0.0.1:54321/functions/v1/chat' \
// //     --header 'apiKey: sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH' \
// //     --data '{"name":"Functions"}'

// // */




// import "@supabase/functions-js/edge-runtime.d.ts";
// import { withSupabase } from "npm:@supabase/server@1";
// const GEMINI_API_URL =
//   "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";

// export default {
//   fetch: withSupabase(
//     { auth: ["publishable"] },
//     async (req, ctx) => {
//       if (req.method !== "POST") {
//         return Response.json(
//           { error: "Method not allowed" },
//           { status: 405 }
//         );
//       }

//       try {
//         const { message } = await req.json();

//         if (!message || typeof message !== "string") {
//           return Response.json(
//             { error: "Please provide a message." },
//             { status: 400 }
//           );
//         }

//         const apiKey = Deno.env.get("GEMINI_API_KEY");

//         if (!apiKey) {
//           throw new Error("Gemini API key is not configured.");
//         }

//         const { data: faqs, error } = await ctx.supabase
//           .from("faqs")
//           .select("question, answer")
//           .eq("is_active", true);

//         if (error) {
//           throw error;
//         }

//         const faqContext = (faqs ?? [])
//           .map(
//             (faq) =>
//               `Question: ${faq.question}\nAnswer: ${faq.answer}`
//           )
//           .join("\n\n");

//         const response = await fetch(
//           `${GEMINI_API_URL}?key=${apiKey}`,
//           {
//             method: "POST",
//             headers: {
//               "Content-Type": "application/json",
//             },
//             body: JSON.stringify({
//               system_instruction: {
//                 parts: [{
//                   text:
//                     "You are a helpful customer support assistant. " +
//                     "Answer using the FAQ information when relevant. " +
//                     "If the answer is not available, say so politely. " +
//                     "Do not invent company policies.\n\n" +
//                     "FAQ information:\n" + faqContext,
//                 }],
//               },
//               contents: [{
//                 role: "user",
//                 parts: [{ text: message }],
//               }],
//             }),
//           }
//         );

//         const result = await response.json();

//         if (!response.ok) {
//           console.error("Gemini error:", result);
//           return Response.json(
//             { error: "Gemini could not generate a response." },
//             { status: 502 }
//           );
//         }

//         const answer =
//           result.candidates?.[0]?.content?.parts
//             ?.map((part: { text?: string }) => part.text ?? "")
//             .join("") ?? "";

//         if (!answer) {
//           throw new Error("Gemini returned an empty response.");
//         }

//         return Response.json({ answer });
//       } catch (error) {
//         console.error("Chat function error:", error);

//         return Response.json(
//           { error: "Something went wrong. Please try again." },
//           { status: 500 }
//         );
//       }
//     }
//   ),
// };




import { createClient } from "npm:@supabase/supabase-js@2";

const GEMINI_API_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const geminiApiKey = Deno.env.get("GEMINI_API_KEY")!;

const adminClient = createClient(
  supabaseUrl,
  supabaseServiceKey
);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers":
          "authorization, x-client-info, apikey, content-type",
      },
    });
  }

  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
  };

  try {
    if (req.method !== "POST") {
      return Response.json(
        { error: "Method not allowed" },
        { status: 405, headers: corsHeaders }
      );
    }

    const authHeader = req.headers.get("Authorization");

    if (!authHeader?.startsWith("Bearer ")) {
      return Response.json(
        { error: "Authentication required." },
        { status: 401, headers: corsHeaders }
      );
    }

    const token = authHeader.replace("Bearer ", "");

  const userClient = createClient(
  supabaseUrl,
  supabaseAnonKey,
  {
    global: {
      headers: {
        Authorization: authHeader,
      },
    },
  }
);

    const { data: userData, error: authError } =
      await userClient.auth.getUser(token);

    if (authError || !userData.user) {
      return Response.json(
        { error: "Invalid authentication." },
        { status: 401, headers: corsHeaders }
      );
    }

    const userId = userData.user.id;

    const { message, conversationId } = await req.json();

    if (
      typeof message !== "string" ||
      !message.trim() ||
      typeof conversationId !== "string"
    ) {
      return Response.json(
        { error: "Message and conversation ID are required." },
        { status: 400, headers: corsHeaders }
      );
    }

    // Verify that this conversation belongs to the signed-in user.
    const { data: conversation, error: conversationError } =
      await adminClient
        .from("conversations")
        .select("id")
        .eq("id", conversationId)
        .eq("user_id", userId)
        .single();

   if (conversationError || !conversation) {
  console.error("Conversation lookup failed:", {
    message: conversationError?.message,
    code: conversationError?.code,
    details: conversationError?.details,
    hint: conversationError?.hint,
  });

  return Response.json(
    { error: "Conversation lookup failed. Check function logs." },
    { status: 403, headers: corsHeaders }
  );
}

    // Load active FAQs.
    const { data: faqs, error: faqError } = await adminClient
      .from("faqs")
      .select("question, answer")
      .eq("is_active", true);

    if (faqError) throw faqError;

    const faqContext = (faqs ?? [])
      .map(
        (faq) =>
          `Question: ${faq.question}\nAnswer: ${faq.answer}`
      )
      .join("\n\n");

    // Ask Gemini.
    const geminiResponse = await fetch(
      `${GEMINI_API_URL}?key=${geminiApiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          system_instruction: {
            parts: [
              {
                text:
                  "You are a helpful customer support assistant. " +
                  "Use the FAQ information when relevant. " +
                  "If an answer is unavailable, say so politely. " +
                  "Never invent company policies.\n\n" +
                  "FAQ information:\n" +
                  faqContext,
              },
            ],
          },
          contents: [
            {
              role: "user",
              parts: [{ text: message.trim() }],
            },
          ],
        }),
      }
    );

    const geminiResult = await geminiResponse.json();

    if (!geminiResponse.ok) {
      console.error("Gemini error:", geminiResult);

      return Response.json(
        { error: "Gemini could not generate a response." },
        { status: 502, headers: corsHeaders }
      );
    }

    const answer =
      geminiResult.candidates?.[0]?.content?.parts
        ?.map((part: { text?: string }) => part.text ?? "")
        .join("") ?? "";

    if (!answer) {
      throw new Error("Gemini returned an empty response.");
    }

    // Save the assistant response securely on the server.
    const { error: saveError } = await adminClient
      .from("messages")
      .insert({
        conversation_id: conversationId,
        user_id: userId,
        role: "assistant",
        content: answer,
      });

    if (saveError) throw saveError;

    return Response.json(
      { answer },
      { headers: corsHeaders }
    );
  } catch (error) {
    console.error("Chat function error:", error);

    return Response.json(
      { error: "Something went wrong. Please try again." },
      { status: 500, headers: corsHeaders }
    );
  }
});

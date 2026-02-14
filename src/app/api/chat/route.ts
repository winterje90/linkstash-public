import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { generateEmbedding } from "@/lib/embeddings";
import { chatWithCollection } from "@/lib/claude";

export async function POST(request: NextRequest) {
  try {
    const { question } = await request.json();

    if (!question || typeof question !== "string") {
      return NextResponse.json(
        { error: "question is required" },
        { status: 400 }
      );
    }

    // Generate embedding for the question
    const questionEmbedding = await generateEmbedding(question);
    const embeddingJson = JSON.stringify(questionEmbedding);

    // Query pgvector for similar posts and contacts in parallel
    const [postsResult, contactsResult] = await Promise.all([
      supabase.rpc("match_posts", {
        query_embedding: embeddingJson,
        match_threshold: 0.3,
        match_count: 10,
      }),
      supabase.rpc("match_contacts", {
        query_embedding: embeddingJson,
        match_threshold: 0.3,
        match_count: 10,
      }),
    ]);

    if (postsResult.error) {
      console.error("Post vector search error:", postsResult.error);
    }
    if (contactsResult.error) {
      console.error("Contact vector search error:", contactsResult.error);
    }

    const similarPosts = postsResult.data || [];
    const similarContacts = contactsResult.data || [];

    if (similarPosts.length === 0 && similarContacts.length === 0) {
      return NextResponse.json({
        response:
          "I couldn't find any relevant posts or contacts in your collection for that question. Try saving more posts or contacts, or rephrasing your question.",
        references: [],
        contactReferences: [],
      });
    }

    // Chat with Claude using the relevant posts and contacts
    const result = await chatWithCollection(
      question,
      similarPosts,
      similarContacts
    );

    return NextResponse.json(result);
  } catch (err) {
    console.error("POST /api/chat error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

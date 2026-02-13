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

    // Query pgvector for top 10 similar posts
    const { data: similarPosts, error } = await supabase.rpc(
      "match_posts",
      {
        query_embedding: JSON.stringify(questionEmbedding),
        match_threshold: 0.3,
        match_count: 10,
      }
    );

    if (error) {
      console.error("Vector search error:", error);
      return NextResponse.json(
        { error: "Failed to search posts" },
        { status: 500 }
      );
    }

    if (!similarPosts || similarPosts.length === 0) {
      return NextResponse.json({
        response:
          "I couldn't find any relevant posts in your collection for that question. Try saving more posts or rephrasing your question.",
        references: [],
      });
    }

    // Chat with Claude using the relevant posts
    const result = await chatWithCollection(question, similarPosts);

    return NextResponse.json(result);
  } catch (err) {
    console.error("POST /api/chat error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

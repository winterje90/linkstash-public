import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { generateSummaryAndTags } from "@/lib/claude";
import { generateEmbedding } from "@/lib/embeddings";
import { validateApiKey } from "@/lib/auth";
import { CreatePostInput } from "@/lib/types";

export async function POST(request: NextRequest) {
  if (!validateApiKey(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body: CreatePostInput = await request.json();

    if (!body.linkedin_url || !body.post_text) {
      return NextResponse.json(
        { error: "linkedin_url and post_text are required" },
        { status: 400 }
      );
    }

    // Check for duplicate
    const { data: existing } = await supabase
      .from("posts")
      .select("id")
      .eq("linkedin_url", body.linkedin_url)
      .single();

    if (existing) {
      return NextResponse.json(
        { error: "Post already saved", id: existing.id },
        { status: 409 }
      );
    }

    // Generate AI summary, tags, and category
    const aiResult = await generateSummaryAndTags(body.post_text, body.author_name);

    // Generate embedding
    const embedding = await generateEmbedding(
      `${body.author_name}: ${body.post_text}`
    );

    const { data, error } = await supabase
      .from("posts")
      .insert({
        linkedin_url: body.linkedin_url,
        author_name: body.author_name || "",
        post_text: body.post_text,
        links: body.links || [],
        notes: body.notes || "",
        summary: aiResult.summary,
        tags: aiResult.tags,
        category: aiResult.category,
        embedding: JSON.stringify(embedding),
      })
      .select()
      .single();

    if (error) {
      console.error("Supabase insert error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    console.error("POST /api/posts error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search");
    const tags = searchParams.get("tags");
    const category = searchParams.get("category");
    const starred = searchParams.get("starred");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const offset = (page - 1) * limit;

    let query = supabase
      .from("posts")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (search) {
      query = query.or(
        `post_text.ilike.%${search}%,summary.ilike.%${search}%,author_name.ilike.%${search}%`
      );
    }

    if (tags) {
      const tagArray = tags.split(",").map((t) => t.trim());
      query = query.contains("tags", tagArray);
    }

    if (category) {
      query = query.eq("category", category);
    }

    if (starred === "true") {
      query = query.eq("is_starred", true);
    }

    const { data, error, count } = await query;

    if (error) {
      console.error("Supabase query error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      posts: data || [],
      total: count || 0,
      page,
      limit,
    });
  } catch (err) {
    console.error("GET /api/posts error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

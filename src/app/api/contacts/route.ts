import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { generateContactTagsAndCategory } from "@/lib/claude";
import { generateEmbedding } from "@/lib/embeddings";
import { validateApiKey } from "@/lib/auth";
import { CreateContactInput } from "@/lib/types";

export async function POST(request: NextRequest) {
  if (!validateApiKey(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body: CreateContactInput = await request.json();

    if (!body.linkedin_url || !body.name) {
      return NextResponse.json(
        { error: "linkedin_url and name are required" },
        { status: 400 }
      );
    }

    // Check for duplicate
    const { data: existing } = await supabase
      .from("contacts")
      .select("id")
      .eq("linkedin_url", body.linkedin_url)
      .single();

    if (existing) {
      return NextResponse.json(
        { error: "Contact already saved", id: existing.id },
        { status: 409 }
      );
    }

    // Generate AI tags, category, and company types
    const aiResult = await generateContactTagsAndCategory({
      name: body.name,
      headline: body.headline || "",
      about: body.about || "",
      company: body.company || "",
      role: body.role || "",
      work_history: (body.work_history || []).map((w) => ({
        company_name: w.company_name,
        role_title: w.role_title,
        date_range: w.date_range,
      })),
    });

    // Generate embedding from contact info
    const embeddingText = [
      body.name,
      body.headline || "",
      body.about || "",
      body.notes || "",
      (body.work_history || [])
        .map((w) => `${w.role_title} at ${w.company_name}`)
        .join(". "),
    ]
      .filter(Boolean)
      .join(". ");

    const embedding = await generateEmbedding(embeddingText);

    // Insert contact
    const { data: contact, error: contactError } = await supabase
      .from("contacts")
      .insert({
        linkedin_url: body.linkedin_url,
        name: body.name,
        headline: body.headline || "",
        profile_photo_url: body.profile_photo_url || "",
        company: body.company || "",
        role: body.role || "",
        location: body.location || "",
        about: body.about || "",
        notes: body.notes || "",
        tags: aiResult.tags,
        category: aiResult.category,
        embedding: JSON.stringify(embedding),
      })
      .select()
      .single();

    if (contactError) {
      console.error("Supabase contact insert error:", contactError);
      return NextResponse.json({ error: contactError.message }, { status: 500 });
    }

    // Insert work history entries
    if (body.work_history && body.work_history.length > 0) {
      const workHistoryRows = body.work_history.map((w, i) => ({
        contact_id: contact.id,
        company_name: w.company_name,
        role_title: w.role_title,
        date_range: w.date_range,
        company_type: aiResult.company_types[i] || "",
        order: w.order ?? i,
      }));

      const { error: whError } = await supabase
        .from("work_history")
        .insert(workHistoryRows);

      if (whError) {
        console.error("Supabase work_history insert error:", whError);
      }
    }

    // Fetch the contact with work history
    const { data: workHistory } = await supabase
      .from("work_history")
      .select("*")
      .eq("contact_id", contact.id)
      .order("order", { ascending: true });

    return NextResponse.json(
      { ...contact, work_history: workHistory || [] },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/contacts error:", err);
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
      .from("contacts")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (search) {
      query = query.or(
        `name.ilike.%${search}%,headline.ilike.%${search}%,about.ilike.%${search}%,company.ilike.%${search}%,role.ilike.%${search}%,notes.ilike.%${search}%`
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

    // Fetch work history for all contacts
    const contactIds = (data || []).map((c) => c.id);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const workHistoryMap: Record<string, any[]> = {};

    if (contactIds.length > 0) {
      const { data: workHistoryData } = await supabase
        .from("work_history")
        .select("*")
        .in("contact_id", contactIds)
        .order("order", { ascending: true });

      if (workHistoryData) {
        for (const wh of workHistoryData) {
          if (!workHistoryMap[wh.contact_id]) {
            workHistoryMap[wh.contact_id] = [];
          }
          workHistoryMap[wh.contact_id].push(wh);
        }
      }
    }

    const contacts = (data || []).map((c) => ({
      ...c,
      work_history: workHistoryMap[c.id] || [],
    }));

    return NextResponse.json({
      contacts,
      total: count || 0,
      page,
      limit,
    });
  } catch (err) {
    console.error("GET /api/contacts error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

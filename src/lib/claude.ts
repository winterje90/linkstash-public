import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
});

export async function generateSummaryAndTags(postText: string, authorName: string) {
  const message = await anthropic.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: `Analyze this LinkedIn post and return a JSON object with three fields:
- "summary": A concise 1-2 sentence summary of the post's key insight or takeaway.
- "tags": An array of 3-6 lowercase tags relevant to the post's topics (e.g., "leadership", "ai", "career-advice").
- "category": A single suggested category for the post (e.g., "Career", "Technology", "Business", "Leadership", "Marketing", "Personal Development").

Post by ${authorName}:
"""
${postText}
"""

Return ONLY valid JSON, no other text.`,
      },
    ],
  });

  const content = message.content[0];
  if (content.type !== "text") {
    throw new Error("Unexpected response type from Claude");
  }

  try {
    // Strip markdown code fences if present
    let text = content.text.trim();
    const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (fenceMatch) {
      text = fenceMatch[1].trim();
    }
    return JSON.parse(text) as {
      summary: string;
      tags: string[];
      category: string;
    };
  } catch {
    return {
      summary: "Unable to generate summary.",
      tags: [] as string[],
      category: "Uncategorized",
    };
  }
}

export async function generateContactTagsAndCategory(
  contact: {
    name: string;
    headline: string;
    about: string;
    company: string;
    role: string;
    work_history: { company_name: string; role_title: string; date_range: string }[];
  }
) {
  const workHistorySummary = contact.work_history
    .map((w) => `${w.role_title} at ${w.company_name} (${w.date_range})`)
    .join("\n");

  const message = await anthropic.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: `Analyze this LinkedIn contact and return a JSON object with three fields:
- "tags": An array of 3-6 lowercase tags describing this person's expertise, industry, and interests (e.g., "ai", "b2b-saas", "product-management", "fintech", "series-b").
- "category": A single category for this person (e.g., "Engineering", "Product", "Sales", "Marketing", "Design", "Founder", "Investor", "Recruiting", "Consulting").
- "company_types": An array of strings, one per work history entry, classifying each company (e.g., "B2B SaaS", "B2C Marketplace", "Consulting", "Big Tech", "Startup", "Agency", "Non-profit"). Return in the same order as the work history entries.

Name: ${contact.name}
Headline: ${contact.headline}
Current company: ${contact.company}
Current role: ${contact.role}
About: ${contact.about}

Work history:
${workHistorySummary || "No work history provided"}

Return ONLY valid JSON, no other text.`,
      },
    ],
  });

  const content = message.content[0];
  if (content.type !== "text") {
    throw new Error("Unexpected response type from Claude");
  }

  try {
    let text = content.text.trim();
    const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (fenceMatch) {
      text = fenceMatch[1].trim();
    }
    return JSON.parse(text) as {
      tags: string[];
      category: string;
      company_types: string[];
    };
  } catch {
    return {
      tags: [] as string[],
      category: "Uncategorized",
      company_types: [] as string[],
    };
  }
}

export async function chatWithCollection(
  question: string,
  relevantPosts: Array<{ author_name: string; post_text: string; summary: string; id: string; linkedin_url: string }>,
  relevantContacts?: Array<{ name: string; headline: string; company: string; role: string; about: string; notes: string; id: string; linkedin_url: string; tags: string[] }>
) {
  const postsContext = relevantPosts
    .map(
      (p, i) =>
        `[Post ${i + 1}] by ${p.author_name} (ID: ${p.id}):\nSummary: ${p.summary}\nFull text: ${p.post_text}\nURL: ${p.linkedin_url}`
    )
    .join("\n\n---\n\n");

  const contactsContext = relevantContacts && relevantContacts.length > 0
    ? relevantContacts
        .map(
          (c, i) =>
            `[Contact ${i + 1}] ${c.name} (ID: ${c.id}):\nHeadline: ${c.headline}\nCompany: ${c.company}\nRole: ${c.role}\nAbout: ${c.about}\nNotes: ${c.notes}\nTags: ${c.tags.join(", ")}\nURL: ${c.linkedin_url}`
        )
        .join("\n\n---\n\n")
    : "";

  const contextParts = [];
  if (postsContext) {
    contextParts.push(`SAVED POSTS:\n\n${postsContext}`);
  }
  if (contactsContext) {
    contextParts.push(`SAVED CONTACTS:\n\n${contactsContext}`);
  }

  const message = await anthropic.messages.create({
    model: "claude-sonnet-4-5-20250929",
    max_tokens: 2048,
    system: `You are a helpful assistant that answers questions based on the user's saved LinkedIn posts and contacts collection.
When referencing posts, mention the author name and include the post ID in brackets like [Post 1].
When referencing contacts, mention their name and include the contact ID in brackets like [Contact 1].
If the saved data doesn't contain relevant information, say so honestly.
Be concise and actionable in your responses.`,
    messages: [
      {
        role: "user",
        content: `Here are the most relevant items from my collection:

${contextParts.join("\n\n===\n\n")}

---

My question: ${question}`,
      },
    ],
  });

  const content = message.content[0];
  if (content.type !== "text") {
    throw new Error("Unexpected response type from Claude");
  }

  const references = relevantPosts.map((p) => ({
    id: p.id,
    author_name: p.author_name,
    summary: p.summary,
    linkedin_url: p.linkedin_url,
  }));

  const contactReferences = (relevantContacts || []).map((c) => ({
    id: c.id,
    name: c.name,
    headline: c.headline,
    linkedin_url: c.linkedin_url,
  }));

  return { response: content.text, references, contactReferences };
}

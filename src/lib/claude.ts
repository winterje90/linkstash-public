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

export async function chatWithCollection(
  question: string,
  relevantPosts: Array<{ author_name: string; post_text: string; summary: string; id: string; linkedin_url: string }>
) {
  const postsContext = relevantPosts
    .map(
      (p, i) =>
        `[Post ${i + 1}] by ${p.author_name} (ID: ${p.id}):\nSummary: ${p.summary}\nFull text: ${p.post_text}\nURL: ${p.linkedin_url}`
    )
    .join("\n\n---\n\n");

  const message = await anthropic.messages.create({
    model: "claude-sonnet-4-5-20250929",
    max_tokens: 2048,
    system: `You are a helpful assistant that answers questions based on the user's saved LinkedIn posts collection.
When referencing posts, mention the author name and include the post ID in brackets like [Post 1].
If the saved posts don't contain relevant information, say so honestly.
Be concise and actionable in your responses.`,
    messages: [
      {
        role: "user",
        content: `Here are the most relevant saved posts from my collection:

${postsContext}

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

  return { response: content.text, references };
}

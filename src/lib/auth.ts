import { NextRequest } from "next/server";

export function validateApiKey(request: NextRequest): boolean {
  const apiKey = request.headers.get("x-api-key");
  const expectedKey = process.env.LINKSTASH_API_KEY;
  if (!expectedKey) return true; // No key configured = no auth required
  return apiKey === expectedKey;
}

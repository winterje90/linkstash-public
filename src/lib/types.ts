export interface Post {
  id: string;
  linkedin_url: string;
  author_name: string;
  post_text: string;
  links: string[];
  summary: string;
  tags: string[];
  category: string;
  notes: string;
  is_starred: boolean;
  embedding?: number[];
  created_at: string;
}

export interface CreatePostInput {
  linkedin_url: string;
  author_name: string;
  post_text: string;
  links: string[];
  notes?: string;
}

export interface UpdatePostInput {
  notes?: string;
  category?: string;
  tags?: string[];
  is_starred?: boolean;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  references?: PostReference[];
}

export interface PostReference {
  id: string;
  author_name: string;
  summary: string;
  linkedin_url: string;
}

export interface PostsQueryParams {
  search?: string;
  tags?: string[];
  category?: string;
  starred?: boolean;
  page?: number;
  limit?: number;
}

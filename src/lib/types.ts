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
  contactReferences?: ContactReference[];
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

// Contact types
export interface WorkHistory {
  id: string;
  contact_id: string;
  company_name: string;
  role_title: string;
  date_range: string;
  company_type: string;
  company_size: string | null;
  order: number;
}

export interface Contact {
  id: string;
  linkedin_url: string;
  name: string;
  headline: string;
  profile_photo_url: string;
  company: string;
  role: string;
  location: string;
  about: string;
  notes: string;
  tags: string[];
  category: string;
  is_starred: boolean;
  embedding?: number[];
  created_at: string;
  work_history?: WorkHistory[];
}

export interface CreateContactInput {
  linkedin_url: string;
  name: string;
  headline?: string;
  profile_photo_url?: string;
  company?: string;
  role?: string;
  location?: string;
  about?: string;
  notes?: string;
  work_history?: {
    company_name: string;
    role_title: string;
    date_range: string;
    order: number;
  }[];
}

export interface UpdateContactInput {
  notes?: string;
  category?: string;
  tags?: string[];
  is_starred?: boolean;
}

export interface ContactReference {
  id: string;
  name: string;
  headline: string;
  linkedin_url: string;
}

export type SessionVisibility = 'public' | 'private';

export type Profile = {
  id: string;
  display_name: string;
  avatar_url: string | null;
  bio?: string | null;
};

export type ReadingSession = {
  id: string;
  host_id: string;
  title: string;
  author: string;
  description: string | null;
  cover_url: string | null;
  visibility: SessionVisibility;
  chapter_count: number;
  created_at: string;
  host?: Profile;
};

export type Chapter = {
  id: string;
  session_id: string;
  index: number;
  title: string | null;
};

export type SessionMember = {
  id: string;
  session_id: string;
  user_id: string;
  joined_at: string;
  profile?: Profile;
};

export type ProgressEntry = {
  id: string;
  session_id: string;
  user_id: string;
  chapter_index: number;
  note: string | null;
  created_at: string;
  profile?: Profile;
};

export type DiscussionPost = {
  id: string;
  discussion_id: string;
  author_id: string;
  parent_id: string | null;
  body: string;
  created_at: string;
  author?: Profile;
  like_count?: number;
  liked_by_me?: boolean;
};

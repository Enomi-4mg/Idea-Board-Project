export type ItemType = "x_post" | "web_article" | "youtube_video" | "unknown";

export type ItemStatus = "inbox" | "pending" | "organized" | "discarded";
export type ProjectStatus = "active" | "paused" | "archived";

export const itemTypes = ["x_post", "web_article", "youtube_video", "unknown"] as const;
export const itemStatuses = ["inbox", "pending", "organized", "discarded"] as const;
export const projectStatuses = ["active", "paused", "archived"] as const;

export type Tag = {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
};

export type Item = {
  id: string;
  user_id: string;
  url: string;
  title: string | null;
  type: ItemType;
  status: ItemStatus;
  note: string | null;
  quote_text: string | null;
  source_title: string | null;
  source_description: string | null;
  site_name: string | null;
  thumbnail_url: string | null;
  metadata_fetched_at: string | null;
  metadata_error: string | null;
  created_at: string;
  updated_at: string;
  tags?: Tag[];
  projects?: Project[];
};

export type Project = {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  created_at: string;
  updated_at: string;
};

export type ItemProject = {
  id: string;
  user_id: string;
  item_id: string;
  project_id: string;
  created_at: string;
};

import type { Folder } from "./folder";

export interface Collection {
  id: number;
  name: string;
  folder: number;
  folder_detail?: Pick<Folder, "id" | "name">;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
}

export interface CreateCollectionDto {
  name: string;
  folder: number;
  status?: "active" | "inactive";
}

export interface UpdateCollectionDto {
  name?: string;
  folder?: number;
  status?: "active" | "inactive";
}

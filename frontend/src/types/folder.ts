export interface Folder {
  id: number;
  name: string;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
}

export interface CreateFolderDto {
  name: string;
  status?: "active" | "inactive";
}

export interface UpdateFolderDto {
  name?: string;
  status?: "active" | "inactive";
}

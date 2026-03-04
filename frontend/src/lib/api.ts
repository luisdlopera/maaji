import { ENV } from "./env";
import type { Folder, CreateFolderDto, UpdateFolderDto } from "@/types/folder";
import type {
  Collection,
  CreateCollectionDto,
  UpdateCollectionDto,
} from "@/types/collection";
import type {
  Product,
  CreateProductDto,
  UpdateProductDto,
} from "@/types/product";
import type {
  Material,
  CreateMaterialDto,
  UpdateMaterialDto,
} from "@/types/material";

// ─── Generic fetch wrapper ───────────────────────────────────────────────────

async function request<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const url = `${ENV.apiUrl}${path}`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options?.headers as Record<string, string>),
  };

  // Optionally attach auth token if present (prepared but not required)
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("auth_token");
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...options, headers });

  if (res.status === 204) return undefined as T;

  if (!res.ok) {
    let message = `Error ${res.status}`;
    try {
      const body = await res.json();
      message = body.detail ?? body.message ?? JSON.stringify(body);
    } catch {
      message = await res.text().catch(() => message);
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

// ─── Paginated response wrapper ──────────────────────────────────────────────

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

function toArray<T>(data: T[] | PaginatedResponse<T>): T[] {
  if (Array.isArray(data)) return data;
  return data.results;
}

// ─── Folders API ─────────────────────────────────────────────────────────────

export const foldersApi = {
  list: (): Promise<Folder[]> =>
    request<Folder[] | PaginatedResponse<Folder>>("/folders/").then(toArray),

  get: (id: number): Promise<Folder> =>
    request<Folder>(`/folders/${id}/`),

  create: (data: CreateFolderDto): Promise<Folder> =>
    request<Folder>("/folders/", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  update: (id: number, data: UpdateFolderDto): Promise<Folder> =>
    request<Folder>(`/folders/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  delete: (id: number): Promise<void> =>
    request<void>(`/folders/${id}/`, { method: "DELETE" }),
};

// ─── Collections API ─────────────────────────────────────────────────────────

export const collectionsApi = {
  list: (params?: { folder_id?: number; search?: string }): Promise<Collection[]> => {
    const qs = new URLSearchParams();
    if (params?.folder_id) qs.set("folder_id", String(params.folder_id));
    if (params?.search) qs.set("search", params.search);
    const query = qs.toString() ? `?${qs}` : "";
    return request<Collection[] | PaginatedResponse<Collection>>(
      `/collections/${query}`,
    ).then(toArray);
  },

  get: (id: number): Promise<Collection> =>
    request<Collection>(`/collections/${id}/`),

  create: (data: CreateCollectionDto): Promise<Collection> =>
    request<Collection>("/collections/", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  update: (id: number, data: UpdateCollectionDto): Promise<Collection> =>
    request<Collection>(`/collections/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  delete: (id: number): Promise<void> =>
    request<void>(`/collections/${id}/`, { method: "DELETE" }),
};

// ─── Products API ─────────────────────────────────────────────────────────────

export interface ProductListParams {
  collection_id?: number;
  folder_id?: number;
  status?: string;
  type?: string;
  search?: string;
}

export const productsApi = {
  list: (params?: ProductListParams): Promise<Product[]> => {
    const qs = new URLSearchParams();
    if (params?.collection_id) qs.set("collection_id", String(params.collection_id));
    if (params?.folder_id) qs.set("folder_id", String(params.folder_id));
    if (params?.status) qs.set("status", params.status);
    if (params?.type) qs.set("type", params.type);
    if (params?.search) qs.set("search", params.search);
    const query = qs.toString() ? `?${qs}` : "";
    return request<Product[] | PaginatedResponse<Product>>(
      `/products/${query}`,
    ).then(toArray);
  },

  get: (id: number): Promise<Product> =>
    request<Product>(`/products/${id}/`),

  create: (data: CreateProductDto): Promise<Product> =>
    request<Product>("/products/", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  update: (id: number, data: UpdateProductDto): Promise<Product> =>
    request<Product>(`/products/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  delete: (id: number): Promise<void> =>
    request<void>(`/products/${id}/`, { method: "DELETE" }),

  /** Assign materials via PATCH or dedicated endpoint */
  setMaterials: (id: number, materialIds: number[]): Promise<Product> =>
    request<Product>(`/products/${id}/`, {
      method: "PATCH",
      body: JSON.stringify({ materials: materialIds }),
    }),

  recalculate: (id: number): Promise<{ task_id?: string; detail?: string }> =>
    request(`/products/${id}/recalculate/`, { method: "POST" }),
};

// ─── Materials API ────────────────────────────────────────────────────────────

export const materialsApi = {
  list: (params?: { search?: string }): Promise<Material[]> => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set("search", params.search);
    const query = qs.toString() ? `?${qs}` : "";
    return request<Material[] | PaginatedResponse<Material>>(
      `/materials/${query}`,
    ).then(toArray);
  },

  get: (id: number): Promise<Material> =>
    request<Material>(`/materials/${id}/`),

  create: (data: CreateMaterialDto): Promise<Material> =>
    request<Material>("/materials/", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  update: (id: number, data: UpdateMaterialDto): Promise<Material> =>
    request<Material>(`/materials/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  delete: (id: number): Promise<void> =>
    request<void>(`/materials/${id}/`, { method: "DELETE" }),
};

// ─── Tasks API ────────────────────────────────────────────────────────────────

export interface TaskRecord {
  task_id: string;
  name?: string;
  status: "PENDING" | "STARTED" | "SUCCESS" | "FAILURE" | "REVOKED" | string;
  result?: unknown;
  created_at?: string;
  started_at?: string;
  duration?: number;
  traceback?: string;
}

export const tasksApi = {
  recent: (): Promise<TaskRecord[]> =>
    request<TaskRecord[] | PaginatedResponse<TaskRecord>>(
      "/tasks/recent/",
    ).then(toArray),

  get: (id: string): Promise<TaskRecord> =>
    request<TaskRecord>(`/tasks/${id}/`),
};

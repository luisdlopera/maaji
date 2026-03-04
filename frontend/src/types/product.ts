import type { Collection } from "./collection";
import type { Material } from "./material";

export type ProductType = "standard" | "custom" | "premium" | string;
export type ProductStatus = "active" | "inactive" | "draft" | string;

export interface Product {
  id: number;
  code: string;
  name: string;
  description?: string;
  type: ProductType;
  status: ProductStatus;
  stock: number;
  production_cost: number;
  collection: number;
  collection_detail?: Pick<Collection, "id" | "name">;
  materials?: number[];
  materials_detail?: Material[];
  created_at: string;
  updated_at: string;
}

export interface CreateProductDto {
  name: string;
  description?: string;
  type: ProductType;
  status: ProductStatus;
  collection: number;
}

export interface UpdateProductDto {
  name?: string;
  description?: string;
  type?: ProductType;
  status?: ProductStatus;
  collection?: number;
  materials?: number[];
}

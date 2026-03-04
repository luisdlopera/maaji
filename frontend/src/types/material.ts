export interface Material {
  id: number;
  name: string;
  unit_value: number;
  quantity: number;
  available: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateMaterialDto {
  name: string;
  unit_value: number;
  quantity: number;
  available?: boolean;
}

export interface UpdateMaterialDto {
  name?: string;
  unit_value?: number;
  quantity?: number;
  available?: boolean;
}

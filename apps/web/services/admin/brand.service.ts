import { apiClient } from "@/lib/api/client";
import type {
  AdminUpdateBrandInput,
  ApiSuccess,
  BrandDto,
} from "@repo/shared";

const BRANDS_PATH = "/admin/brands";

export async function getAdminBrands(): Promise<BrandDto[]> {
  const response = await apiClient.get<ApiSuccess<BrandDto[]>>(BRANDS_PATH);
  return response.data.data;
}

export async function updateAdminBrand({
  id,
  data,
}: {
  id: string;
  data: AdminUpdateBrandInput;
}): Promise<BrandDto> {
  const response = await apiClient.patch<ApiSuccess<BrandDto>>(
    `${BRANDS_PATH}/${id}`,
    data,
  );
  return response.data.data;
}

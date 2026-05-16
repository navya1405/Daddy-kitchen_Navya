import { apiClient } from "@/lib/api/client";
import type {
  AdminBannerDto,
  AdminCreateBannerInput,
  AdminUpdateBannerInput,
  ApiSuccess,
} from "@repo/shared";

const BANNERS_PATH = "/admin/banners";

export async function getAdminBanners(): Promise<AdminBannerDto[]> {
  const response =
    await apiClient.get<ApiSuccess<AdminBannerDto[]>>(BANNERS_PATH);
  return response.data.data;
}

export async function createAdminBanner(
  data: AdminCreateBannerInput,
): Promise<AdminBannerDto> {
  const response = await apiClient.post<ApiSuccess<AdminBannerDto>>(
    BANNERS_PATH,
    data,
  );
  return response.data.data;
}

export async function updateAdminBanner({
  id,
  data,
}: {
  id: string;
  data: AdminUpdateBannerInput;
}): Promise<AdminBannerDto> {
  const response = await apiClient.patch<ApiSuccess<AdminBannerDto>>(
    `${BANNERS_PATH}/${id}`,
    data,
  );
  return response.data.data;
}

export async function deleteAdminBanner(id: string): Promise<boolean> {
  await apiClient.delete(`${BANNERS_PATH}/${id}`);
  return true;
}

import { apiClient } from "@/lib/api/client";
import type {
  AdminCreateCategoryInput,
  AdminCreateMenuItemInput,
  AdminListMenuItemsQuery,
  AdminUpdateCategoryInput,
  AdminUpdateKitchenStatusInput,
  AdminUpdateMenuItemInput,
  AdminUpdateMenuItemPriceInput,
  AdminUpdateMenuItemStatusInput,
  ApiSuccess,
  CategoryDto,
  KitchenDto,
  MenuItemDto,
} from "@repo/shared";

const KITCHENS_PATH = "/admin/kitchens";
const MENU_ITEMS_PATH = "/admin/menu-items";

export async function getAdminKitchens(): Promise<KitchenDto[]> {
  const response =
    await apiClient.get<ApiSuccess<KitchenDto[]>>(KITCHENS_PATH);
  return response.data.data;
}

export async function updateAdminKitchenStatus({
  id,
  data,
}: {
  id: string;
  data: AdminUpdateKitchenStatusInput;
}): Promise<KitchenDto> {
  const response = await apiClient.patch<ApiSuccess<KitchenDto>>(
    `${KITCHENS_PATH}/${id}`,
    data,
  );
  return response.data.data;
}

export async function getAdminKitchenCategories(
  kitchenId: string,
): Promise<CategoryDto[]> {
  const response = await apiClient.get<ApiSuccess<CategoryDto[]>>(
    `${KITCHENS_PATH}/${kitchenId}/categories`,
  );
  return response.data.data;
}

export async function createAdminKitchenCategory({
  kitchenId,
  data,
}: {
  kitchenId: string;
  data: AdminCreateCategoryInput;
}): Promise<CategoryDto> {
  const response = await apiClient.post<ApiSuccess<CategoryDto>>(
    `${KITCHENS_PATH}/${kitchenId}/categories`,
    data,
  );
  return response.data.data;
}

export async function updateAdminKitchenCategory({
  kitchenId,
  categoryId,
  data,
}: {
  kitchenId: string;
  categoryId: string;
  data: AdminUpdateCategoryInput;
}): Promise<CategoryDto> {
  const response = await apiClient.patch<ApiSuccess<CategoryDto>>(
    `${KITCHENS_PATH}/${kitchenId}/categories/${categoryId}`,
    data,
  );
  return response.data.data;
}

export async function deleteAdminKitchenCategory({
  kitchenId,
  categoryId,
}: {
  kitchenId: string;
  categoryId: string;
}): Promise<boolean> {
  await apiClient.delete(
    `${KITCHENS_PATH}/${kitchenId}/categories/${categoryId}`,
  );
  return true;
}

export async function getAdminMenuItems(
  query: AdminListMenuItemsQuery = {},
): Promise<MenuItemDto[]> {
  const params: Record<string, string> = {};
  if (query.kitchenId) params.kitchenId = query.kitchenId;
  if (query.search) params.search = query.search;
  if (query.status) params.status = query.status;

  const response = await apiClient.get<ApiSuccess<MenuItemDto[]>>(
    MENU_ITEMS_PATH,
    { params },
  );
  return response.data.data;
}

export async function createAdminMenuItem(
  data: AdminCreateMenuItemInput,
): Promise<MenuItemDto> {
  const response = await apiClient.post<ApiSuccess<MenuItemDto>>(
    MENU_ITEMS_PATH,
    data,
  );
  return response.data.data;
}

export async function updateAdminMenuItem({
  id,
  data,
}: {
  id: string;
  data: AdminUpdateMenuItemInput;
}): Promise<MenuItemDto> {
  const response = await apiClient.patch<ApiSuccess<MenuItemDto>>(
    `${MENU_ITEMS_PATH}/${id}`,
    data,
  );
  return response.data.data;
}

export async function updateAdminMenuItemPrice({
  id,
  data,
}: {
  id: string;
  data: AdminUpdateMenuItemPriceInput;
}): Promise<MenuItemDto> {
  const response = await apiClient.patch<ApiSuccess<MenuItemDto>>(
    `${MENU_ITEMS_PATH}/${id}/price`,
    data,
  );
  return response.data.data;
}

export async function updateAdminMenuItemStatus({
  id,
  data,
}: {
  id: string;
  data: AdminUpdateMenuItemStatusInput;
}): Promise<MenuItemDto> {
  const response = await apiClient.patch<ApiSuccess<MenuItemDto>>(
    `${MENU_ITEMS_PATH}/${id}/status`,
    data,
  );
  return response.data.data;
}

export async function deleteAdminMenuItem(id: string): Promise<boolean> {
  await apiClient.delete(`${MENU_ITEMS_PATH}/${id}`);
  return true;
}

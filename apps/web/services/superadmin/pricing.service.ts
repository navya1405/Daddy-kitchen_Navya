import type {
  AdminCreatePricingRuleInput,
  AdminPricingRuleDto,
  AdminUpdatePricingRuleInput,
  ApiSuccess,
} from "@repo/shared";

import { apiClient } from "@/lib/api/client";

const PRICING_RULES_PATH = "/superadmin/pricing-rules";

export async function getSuperadminPricingRules(): Promise<AdminPricingRuleDto[]> {
  const response = await apiClient.get<ApiSuccess<AdminPricingRuleDto[]>>(
    PRICING_RULES_PATH,
  );
  return response.data.data;
}

export async function createSuperadminPricingRule(
  data: AdminCreatePricingRuleInput,
): Promise<AdminPricingRuleDto> {
  const response = await apiClient.post<ApiSuccess<AdminPricingRuleDto>>(
    PRICING_RULES_PATH,
    data,
  );
  return response.data.data;
}

export async function updateSuperadminPricingRule({
  id,
  data,
}: {
  id: string;
  data: AdminUpdatePricingRuleInput;
}): Promise<AdminPricingRuleDto> {
  const response = await apiClient.patch<ApiSuccess<AdminPricingRuleDto>>(
    `${PRICING_RULES_PATH}/${id}`,
    data,
  );
  return response.data.data;
}

export async function deactivateSuperadminPricingRule(
  id: string,
): Promise<AdminPricingRuleDto> {
  const response = await apiClient.post<ApiSuccess<AdminPricingRuleDto>>(
    `${PRICING_RULES_PATH}/${id}/deactivate`,
  );
  return response.data.data;
}

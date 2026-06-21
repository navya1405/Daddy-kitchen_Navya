import type {
  ApiSuccess,
  CustomerFeedbackDto,
  CustomerFeedbackEligibilityDto,
  CustomerFeedbackSubmitRequest,
  Market,
} from "@repo/shared";

import { apiClient } from "@/lib/api/client";

const BASE_PATH = "/feedback";

function marketHeaders(market: Market) {
  return {
    "x-dk-market": market,
  };
}

export async function getFeedbackEligibility({
  market,
  orderId,
}: {
  market: Market;
  orderId: string;
}): Promise<CustomerFeedbackEligibilityDto> {
  const response = await apiClient.get<
    ApiSuccess<CustomerFeedbackEligibilityDto>
  >(`${BASE_PATH}/eligibility/${encodeURIComponent(orderId)}`, {
    headers: marketHeaders(market),
  });

  return response.data.data;
}

export async function submitFeedback({
  market,
  orderId,
  data,
}: {
  market: Market;
  orderId: string;
  data: CustomerFeedbackSubmitRequest;
}): Promise<CustomerFeedbackDto> {
  const response = await apiClient.post<ApiSuccess<CustomerFeedbackDto>>(
    `${BASE_PATH}/${encodeURIComponent(orderId)}`,
    data,
    { headers: marketHeaders(market) },
  );

  return response.data.data;
}

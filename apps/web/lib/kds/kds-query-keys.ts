export const kdsKeys = {
  all: ["kds"] as const,
  outlet: (code: string) => [...kdsKeys.all, code] as const,
  lists: (code: string) => [...kdsKeys.outlet(code), "list"] as const,
  list: (
    code: string,
    station: string,
    view: string,
    filters?: object,
  ) =>
    [
      ...kdsKeys.lists(code),
      station,
      view,
      filters ?? {},
    ] as const,
  orders: (code: string) => [...kdsKeys.outlet(code), "order"] as const,
  order: (code: string, id: string) =>
    [...kdsKeys.orders(code), id] as const,
  deliveryStaff: (code: string) =>
    [...kdsKeys.outlet(code), "delivery-staff"] as const,
};

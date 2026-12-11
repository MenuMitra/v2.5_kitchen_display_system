/**
 * Helpers for KDS order tab lists so tab badge counts always match rendered cards.
 */

export function hasOrderItems(order) {
  const menus = Array.isArray(order?.menu_details) ? order.menu_details : [];
  const combos = Array.isArray(order?.combo_details) ? order.combo_details : [];
  return menus.length > 0 || combos.length > 0;
}

export function getVisibleCookingOrders(cookingOrders) {
  if (!Array.isArray(cookingOrders)) return [];
  return cookingOrders.filter(hasOrderItems);
}

function sortOrdersNewestFirst(orders) {
  return [...orders].sort(
    (a, b) => new Date(b.date_time || 0).getTime() - new Date(a.date_time || 0).getTime()
  );
}

/**
 * Merge served orders with any cooking orders that already have served items.
 * Excludes cooking orders with 0 served items (which renderOrders hides in Pick Up)
 * so PICK UP(N) matches the cards actually shown in the PICK UP tab.
 */
export function buildPickUpOrders(cookingOrders, servedOrders) {
  const map = new Map();
  const combined = [
    ...(Array.isArray(cookingOrders) ? cookingOrders : []),
    ...(Array.isArray(servedOrders) ? servedOrders : []),
  ];

  combined.forEach((order) => {
    if (!order || order.order_id == null) return;
    const key = String(order.order_id);
    const existing = map.get(key);
    if (!existing || existing.order_status !== "served") {
      map.set(key, order);
    }
  });

  const orders = Array.from(map.values())
    .map((order) => ({
      ...order,
      order_status: order.order_status === "served" ? "served" : "cooking",
      menu_details: Array.isArray(order.menu_details)
        ? order.menu_details.filter((m) => m.menu_status === "served")
        : [],
      combo_details: Array.isArray(order.combo_details)
        ? order.combo_details.filter((c) => c.menu_status === "served")
        : [],
    }))
    .filter((order) => order.order_status === "served" || hasOrderItems(order));

  return sortOrdersNewestFirst(orders);
}

export function buildAllOrders(placedOrders, cookingOrders, servedOrders) {
  const map = new Map();
  const combined = [
    ...(Array.isArray(placedOrders) ? placedOrders : []),
    ...getVisibleCookingOrders(cookingOrders),
    ...(Array.isArray(servedOrders) ? servedOrders : []),
  ];

  combined.forEach((order) => {
    if (!order || order.order_id == null) return;
    map.set(String(order.order_id), order);
  });

  return sortOrdersNewestFirst(Array.from(map.values()));
}

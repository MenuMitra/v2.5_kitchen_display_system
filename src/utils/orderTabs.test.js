import {
  buildAllOrders,
  buildPickUpOrders,
  getVisibleCookingOrders,
} from "./orderTabs";

describe("orderTabs count and filtering helpers", () => {
  const cookingOnlyOrder = {
    order_id: 2,
    order_number: "000002",
    order_status: "cooking",
    date_time: "2026-12-11T12:45:00",
    menu_details: [
      { menu_id: 1, menu_name: "Tandoori Roti", menu_status: "cooking" },
    ],
    combo_details: [],
  };

  const partiallyServedCookingOrder = {
    order_id: 1,
    order_number: "000001",
    order_status: "cooking",
    date_time: "2026-12-11T12:38:00",
    menu_details: [
      { menu_id: 1, menu_name: "Tandoori Roti", menu_status: "served" },
      { menu_id: 2, menu_name: "Butter Chapati", menu_status: "cooking" },
    ],
    combo_details: [],
  };

  const servedOrder = {
    order_id: 3,
    order_number: "000003",
    order_status: "served",
    date_time: "2026-12-11T12:50:00",
    menu_details: [
      { menu_id: 3, menu_name: "Butter Naan", menu_status: "served" },
    ],
    combo_details: [],
  };

  test("excludes cooking orders with zero served items from Pick Up count", () => {
    const pickUp = buildPickUpOrders(
      [cookingOnlyOrder, partiallyServedCookingOrder],
      []
    );

    expect(pickUp).toHaveLength(1);
    expect(pickUp[0].order_id).toBe(1);
    expect(pickUp[0].menu_details).toHaveLength(1);
  });

  test("returns 0 Pick Up orders when all cooking orders have 0 served items", () => {
    const cookingOrderOne = { ...cookingOnlyOrder, order_id: 1, order_number: "000001" };
    const pickUp = buildPickUpOrders([cookingOrderOne, cookingOnlyOrder], []);

    expect(pickUp).toHaveLength(0);
    expect(getVisibleCookingOrders([cookingOrderOne, cookingOnlyOrder])).toHaveLength(2);
  });

  test("counts 1 cooking + 1 served cleanly without leaking cooking into Pick Up", () => {
    const pickUp = buildPickUpOrders([cookingOnlyOrder], [servedOrder]);
    const cooking = getVisibleCookingOrders([cookingOnlyOrder]);
    const all = buildAllOrders([], [cookingOnlyOrder], [servedOrder]);

    expect(cooking).toHaveLength(1);
    expect(pickUp).toHaveLength(1);
    expect(pickUp[0].order_id).toBe(3);
    expect(all).toHaveLength(2);
  });

  test("deduplicates matching order_id across number and string types", () => {
    const stringIdServed = { ...servedOrder, order_id: "1" };
    const pickUp = buildPickUpOrders([partiallyServedCookingOrder], [stringIdServed]);
    const all = buildAllOrders([], [partiallyServedCookingOrder], [stringIdServed]);

    expect(pickUp).toHaveLength(1);
    expect(pickUp[0].order_status).toBe("served");
    expect(all).toHaveLength(1);
  });

  test("excludes cooking orders with no items from cooking and all counts", () => {
    const emptyCooking = {
      order_id: 9,
      order_status: "cooking",
      menu_details: [],
      combo_details: [],
    };

    expect(getVisibleCookingOrders([emptyCooking, cookingOnlyOrder])).toHaveLength(1);
    expect(buildAllOrders([], [emptyCooking, cookingOnlyOrder], [])).toHaveLength(1);
  });
});

import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import NoticeAlerts from "./NoticeAlerts";

describe("NoticeAlerts", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("shows only the newest KDS notice returned by the API", async () => {
    jest.spyOn(global, "fetch").mockResolvedValue({
      ok: true,
      json: async () => [
        {
          notice_id: 3,
          title: "Newest KDS notice",
          description: "Latest update with all text visible",
          overview: "Full overview is visible",
        },
        { notice_id: 2, title: "Older notice", description: "Previous update" },
        { notice_id: 1, title: "Oldest notice", description: "Earlier update" },
      ],
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <MemoryRouter>
        <QueryClientProvider client={queryClient}>
          <NoticeAlerts />
        </QueryClientProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText("Newest KDS notice")).toBeInTheDocument();
    expect(
      screen.getByText("Latest update with all text visible")
    ).toBeInTheDocument();
    expect(screen.getByText("Full overview is visible")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /read details/i })).toBeNull();
    expect(screen.queryByText("Older notice")).not.toBeInTheDocument();
    expect(screen.queryByText("Oldest notice")).not.toBeInTheDocument();
  });

  test("renders title-only text banner without detailed layout class or empty fields", async () => {
    jest.spyOn(global, "fetch").mockResolvedValue({
      ok: true,
      json: async () => [
        {
          notice_id: 4,
          title: "Only title notice",
          description: "   ",
          overview: "",
        },
      ],
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    const { container } = render(
      <MemoryRouter>
        <QueryClientProvider client={queryClient}>
          <NoticeAlerts />
        </QueryClientProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText("Only title notice")).toBeInTheDocument();
    const article = container.querySelector("article.notice-banner--text");
    expect(article).toBeInTheDocument();
    expect(article).not.toHaveClass("notice-banner--text-detailed");
    expect(container.querySelector(".notice-banner__description")).toBeNull();
    expect(container.querySelector(".notice-banner__overview")).toBeNull();
  });

  test("renders title and description banner without overview", async () => {
    jest.spyOn(global, "fetch").mockResolvedValue({
      ok: true,
      json: async () => [
        {
          notice_id: 5,
          title: "Title with description",
          description: "Short description text",
        },
      ],
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    const { container } = render(
      <MemoryRouter>
        <QueryClientProvider client={queryClient}>
          <NoticeAlerts />
        </QueryClientProvider>
      </MemoryRouter>
    );

    expect(
      await screen.findByText("Title with description")
    ).toBeInTheDocument();
    expect(screen.getByText("Short description text")).toBeInTheDocument();
    const article = container.querySelector("article.notice-banner--text");
    expect(article).toBeInTheDocument();
    expect(article).not.toHaveClass("notice-banner--text-detailed");
    expect(container.querySelector(".notice-banner__overview")).toBeNull();
  });
});

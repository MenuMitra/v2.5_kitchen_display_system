import React from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { V2_4_COMMON_BASE } from "../config";
import { buildAuthHeaders } from "../utils/apiClient";
import { logoutAndRedirect } from "../utils/authStorage";
import "./NoticeAlerts.css";

const NOTICE_REFRESH_INTERVAL = 5 * 60 * 1000;

async function fetchNoticeAlerts(navigate) {
  const response = await fetch(`${V2_4_COMMON_BASE}/get_notice_alerts`, {
    method: "GET",
    headers: buildAuthHeaders(),
  });

  if (response.status === 401) {
    logoutAndRedirect(navigate);
    throw new Error("Session expired");
  }
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const alerts = await response.json();
  if (
    !Array.isArray(alerts) ||
    alerts.some(
      (alert) => !alert || typeof alert !== "object" || Array.isArray(alert)
    )
  ) {
    throw new Error("The notice alerts response had an invalid format");
  }
  return alerts;
}

function NoticeAlert({ alert }) {
  const title = typeof alert.title === "string" ? alert.title.trim() : "";
  const description =
    typeof alert.description === "string" ? alert.description.trim() : "";
  const overview =
    typeof alert.overview === "string" ? alert.overview.trim() : "";
  const image = typeof alert.image === "string" ? alert.image.trim() : "";
  const hasDetails = Boolean(description && overview);

  return (
    <article
      className={`notice-banner ${
        image
          ? "notice-banner--image"
          : `notice-banner--text${hasDetails ? " notice-banner--text-detailed" : ""}`
      }`}
      aria-label={title || "Notice"}
    >
      {image && (
        <img
          className="notice-banner__image"
          src={image}
          alt={title || "Notice"}
          onError={(event) => {
            event.currentTarget.hidden = true;
          }}
          style={{
            aspectRatio:
              Number(alert.image_width) > 0 && Number(alert.image_height) > 0
                ? `${Number(alert.image_width)} / ${Number(alert.image_height)}`
                : undefined,
          }}
        />
      )}
      {!image && (
        <>
          <span className="notice-banner__icon" aria-hidden="true">
            <i className="ri-megaphone-line" />
          </span>
          <div className="notice-banner__content">
            {title && <h2 className="notice-banner__title">{title}</h2>}
            {description && (
              <p className="notice-banner__description">{description}</p>
            )}
            {overview && (
              <div className="notice-banner__overview">
                <h3>Overview</h3>
                <p>{overview}</p>
              </div>
            )}
          </div>
        </>
      )}
    </article>
  );
}

export default function NoticeAlerts() {
  const navigate = useNavigate();
  const {
    data: alerts = [],
    error,
  } = useQuery({
    queryKey: ["notice-alerts"],
    queryFn: () => fetchNoticeAlerts(navigate),
    staleTime: NOTICE_REFRESH_INTERVAL,
    refetchInterval: NOTICE_REFRESH_INTERVAL,
    retry: false,
  });

  if (error) {
    return (
      <div className="notice-banner__error" role="alert">
        Notice alerts could not be loaded: {error.message}
      </div>
    );
  }

  const latestAlert = alerts.find((alert) => {
    return ["title", "description", "overview", "image"].some(
      (key) => typeof alert[key] === "string" && alert[key].trim() !== ""
    );
  });

  if (!latestAlert) return null;

  return (
    <section className="notice-alerts" aria-label="Notice alerts">
      <NoticeAlert
        key={String(latestAlert.notice_id ?? latestAlert.timestamp ?? "notice")}
        alert={latestAlert}
      />
    </section>
  );
}

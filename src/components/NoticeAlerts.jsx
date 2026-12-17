import React, { useState } from "react";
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
  const [isExpanded, setIsExpanded] = useState(false);
  const title = typeof alert.title === "string" ? alert.title : "";
  const description =
    typeof alert.description === "string" ? alert.description : "";
  const overview = typeof alert.overview === "string" ? alert.overview : "";
  const image = typeof alert.image === "string" ? alert.image : "";
  const preview = description || overview;
  const hasDetails = Boolean(!image && (description || overview));

  return (
    <article
      className={`notice-banner ${
        image ? "notice-banner--image" : "notice-banner--text"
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
        <span className="notice-banner__icon" aria-hidden="true">
          <i className="ri-megaphone-line" />
        </span>
      )}
      <div className="notice-banner__content">
        {!image && title && (
          <h2 className="notice-banner__title">{title}</h2>
        )}
        {!image && preview && !isExpanded && (
          <p className="notice-banner__preview">{preview}</p>
        )}
        {!image && isExpanded && description && (
          <p className="notice-banner__details">{description}</p>
        )}
        {!image && isExpanded && overview && (
          <div className="notice-banner__overview">
            <h3>Overview</h3>
            <p>{overview}</p>
          </div>
        )}
        {hasDetails && (
          <div className="notice-banner__actions">
            <button
              type="button"
              className="notice-banner__details-button"
              aria-expanded={isExpanded}
              onClick={() => setIsExpanded((expanded) => !expanded)}
            >
              {isExpanded ? "Show less" : "Read details"}
            </button>
          </div>
        )}
      </div>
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

  const visibleAlerts = alerts
    .map((alert, index) => ({
      alert,
      key: String(alert.notice_id ?? `${alert.timestamp ?? "notice"}-${index}`),
    }))
    .filter(({ alert }) => {
      return alert.title || alert.description || alert.overview || alert.image;
    });

  if (visibleAlerts.length === 0) return null;

  return (
    <section className="notice-alerts" aria-label="Notice alerts">
      {visibleAlerts.map(({ alert, key }) => (
        <NoticeAlert key={key} alert={alert} />
      ))}
    </section>
  );
}

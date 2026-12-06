import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

function NotificationBell() {
  const navigate = useNavigate();
  const wrapRef = useRef(null);
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);

  // Load notifications on mount and poll every 60 seconds
  useEffect(() => {
    let cancelled = false;

    async function fetchNotifications() {
      try {
        const res = await api.get("/notifications");
        if (!cancelled && Array.isArray(res.data)) {
          setNotifications(res.data);
        }
      } catch {
        // Ignore transient polling failures
      }
    }

    fetchNotifications();
    const timer = setInterval(fetchNotifications, 60000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  // Close dropdown on outside click or Escape
  useEffect(() => {
    if (!isOpen) return undefined;

    function handleClickOutside(event) {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  async function handleItemClick(item) {
    if (!item.read) {
      setNotifications((prev) =>
        prev.map((n) => (n._id === item._id ? { ...n, read: true } : n))
      );
      try {
        await api.put(`/notifications/${item._id}/read`);
      } catch {
        // Navigation proceeds even if mark-read fails
      }
    }
    setIsOpen(false);
    navigate(item.link || "/");
  }

  async function handleMarkAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await api.put("/notifications/read-all");
    } catch {
      // Non-blocking
    }
  }

  return (
    <div className="notif-wrap" ref={wrapRef}>
      <button
        type="button"
        className="notif-bell-btn"
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unreadCount > 0 && (
          <span className="notif-count">{unreadCount > 9 ? "9+" : unreadCount}</span>
        )}
      </button>

      {isOpen && (
        <div
          className="notif-dropdown"
          role="dialog"
          aria-label="Notifications"
        >
          <div className="notif-header">
            <strong>Notifications</strong>
            {unreadCount > 0 && (
              <button
                type="button"
                className="btn btn-small btn-secondary"
                onClick={handleMarkAllRead}
              >
                Mark all read
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <p className="notif-empty">
              No notifications yet. Alerts appear here for notices, assignments,
              marks, and low attendance.
            </p>
          ) : (
            <ul className="notif-list">
              {notifications.map((item) => (
                <li key={item._id}>
                  <button
                    type="button"
                    className={item.read ? "notif-item" : "notif-item unread"}
                    onClick={() => handleItemClick(item)}
                  >
                    <span className="notif-msg">{item.message}</span>
                    <span className="notif-time">
                      {item.createdAt
                        ? new Date(item.createdAt).toLocaleDateString()
                        : ""}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export default NotificationBell;

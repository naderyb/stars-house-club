"use client";

import { useEffect, useState } from "react";
import { formatPrice } from "@/data/menu";
import type {
  ClosedTab,
  OrderHistoryPage,
  OrderHistoryTab,
} from "@/lib/admin/tabTypes";
import extra from "./AdminExtras.module.css";
import styles from "./MenuManager.module.css";

interface Props {
  initialPage: OrderHistoryPage;
  onUndo: (tab: ClosedTab) => void;
}

const timeFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Algiers",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const dayFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Africa/Algiers",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const isToday = (value: string) =>
  dayFmt.format(new Date(value)) === dayFmt.format(new Date());

export default function OrderHistory({ initialPage, onUndo }: Props) {
  const [history, setHistory] = useState(initialPage);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setHistory(initialPage);
  }, [initialPage]);

  const loadPage = async (page: number) => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/order-history?page=${page}`, {
        cache: "no-store",
      });
      const data = (await response.json().catch(() => null)) as
        | (OrderHistoryPage & { message?: string })
        | null;
      if (!response.ok || !data || !Array.isArray(data.orders)) {
        setError(data?.message ?? "Unable to load order history.");
        return;
      }
      setHistory(data);
      setExpandedId(null);
    } catch {
      setError("Network problem. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const pageCount = Math.max(1, Math.ceil(history.total / history.pageSize));

  return (
    <section className={`paper ${styles.card}`} aria-label="Order history">
      <div className={extra.panelHead}>
        <h2 className={styles.catTitle}>All paid orders</h2>
        <span className={extra.muted}>{history.total} total</span>
      </div>
      {history.orders.length === 0 ? (
        <p className={extra.muted}>No paid orders yet.</p>
      ) : (
        <ul className={extra.historyList}>
          {history.orders.map((order: OrderHistoryTab) => {
            const expanded = expandedId === order.id;
            const name = order.name.trim() || "Customer name cleared";
            return (
              <li key={order.id}>
                <button
                  type="button"
                  className={extra.historyCard}
                  aria-expanded={expanded}
                  onClick={() =>
                    setExpandedId(expanded ? null : order.id)
                  }
                >
                  <span>
                    <strong>{name}</strong>
                    <small>
                      Paid {timeFmt.format(new Date(order.closed_at))}
                    </small>
                  </span>
                  <span>
                    <strong>{formatPrice(order.total)}</strong>
                    <small>
                      {order.items.length} line
                      {order.items.length === 1 ? "" : "s"}
                    </small>
                  </span>
                </button>
                {expanded && (
                  <div className={extra.historyDetails}>
                    <p className={extra.muted}>
                      Started {timeFmt.format(new Date(order.created_at))}
                    </p>
                    {order.items.length === 0 ? (
                      <p className={extra.muted}>No items recorded.</p>
                    ) : (
                      <ul className={extra.historyItems}>
                        {order.items.map((item) => (
                          <li key={item.id}>
                            <span>
                              <strong>
                                {item.qty} × {item.name}
                              </strong>
                              <small>
                                {item.paid_at
                                  ? `Paid ${timeFmt.format(new Date(item.paid_at))}`
                                  : "Payment time unavailable"}
                              </small>
                            </span>
                            <strong>
                              {formatPrice(item.price * item.qty)}
                            </strong>
                          </li>
                        ))}
                      </ul>
                    )}
                    {isToday(order.closed_at) && (
                      <button
                        type="button"
                        className={extra.smallBtn}
                        onClick={() =>
                          onUndo({
                            id: order.id,
                            name,
                            closed_at: order.closed_at,
                            total: order.total,
                          })
                        }
                      >
                        Undo payment
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {error && (
        <p className={extra.historyError} role="alert">
          {error}
        </p>
      )}
      {pageCount > 1 && (
        <div className={extra.pageControls}>
          <button
            type="button"
            className={extra.smallBtn}
            disabled={loading || history.page <= 1}
            onClick={() => loadPage(history.page - 1)}
          >
            Previous
          </button>
          <span aria-live="polite">
            Page {history.page} of {pageCount}
          </span>
          <button
            type="button"
            className={extra.smallBtn}
            disabled={loading || history.page >= pageCount}
            onClick={() => loadPage(history.page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
}

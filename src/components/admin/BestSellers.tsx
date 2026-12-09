"use client";

import { useState } from "react";
import { formatPrice } from "@/data/menu";
import extra from "./AdminExtras.module.css";
import styles from "./MenuManager.module.css";

interface BestSellerItem {
  name: string;
  qty: number;
  revenue: number;
}

interface BuyerOrder {
  id: string;
  name: string;
  qty: number;
  paid_at: string;
}

interface BuyerPage {
  orders: BuyerOrder[];
  page: number;
  pageSize: number;
  total: number;
}

interface Props {
  items: BestSellerItem[];
}

const timeFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Algiers",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export default function BestSellers({ items }: Props) {
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [buyerPage, setBuyerPage] = useState<BuyerPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadBuyers = async (item: string, page: number) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ item, page: String(page) });
      const response = await fetch(`/api/admin/item-orders?${params}`, {
        cache: "no-store",
      });
      const data = (await response.json().catch(() => null)) as
        | (BuyerPage & { message?: string })
        | null;
      if (!response.ok || !data || !Array.isArray(data.orders)) {
        setError(data?.message ?? "Unable to load customers for this item.");
        return;
      }
      setBuyerPage(data);
    } catch {
      setError("Network problem. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const selectItem = (name: string) => {
    if (selectedItem === name) {
      setSelectedItem(null);
      setBuyerPage(null);
      setError("");
      return;
    }
    setSelectedItem(name);
    setBuyerPage(null);
    void loadBuyers(name, 1);
  };

  const pageCount = buyerPage
    ? Math.max(1, Math.ceil(buyerPage.total / buyerPage.pageSize))
    : 1;

  return (
    <section
      className={`paper ${styles.card}`}
      aria-label="Items ordered today"
    >
      <h2 className={styles.catTitle}>Items ordered today</h2>
      {items.length === 0 ? (
        <p className={extra.muted}>Nothing paid yet today.</p>
      ) : (
        <ul className={extra.topList}>
          {items.map((item) => (
            <li key={item.name}>
              <button
                type="button"
                className={extra.topItem}
                aria-expanded={selectedItem === item.name}
                onClick={() => selectItem(item.name)}
              >
                {item.qty} × {item.name}
              </button>
              <span>{formatPrice(item.revenue)}</span>
            </li>
          ))}
        </ul>
      )}
      {selectedItem && (
        <div className={extra.historyDetails} aria-live="polite">
          <div className={extra.panelHead}>
            <h3 className={styles.catTitle}>Customers who ordered {selectedItem}</h3>
            {buyerPage && <strong>{buyerPage.total} orders</strong>}
          </div>
          {loading && <p className={extra.muted}>Loading customers…</p>}
          {error && (
            <p className={extra.historyError} role="alert">
              {error}
            </p>
          )}
          {!loading && buyerPage?.orders.length === 0 && (
            <p className={extra.muted}>No paid orders for this item today.</p>
          )}
          {buyerPage && buyerPage.orders.length > 0 && (
            <>
              <ul className={extra.historyItems}>
                {buyerPage.orders.map((order) => (
                  <li key={order.id}>
                    <span>
                      <strong>
                        {order.name.trim() || "Customer name unavailable"} ·{" "}
                        {order.qty} × {selectedItem}
                      </strong>
                      <small>{timeFmt.format(new Date(order.paid_at))}</small>
                    </span>
                  </li>
                ))}
              </ul>
              {pageCount > 1 && (
                <div className={extra.pageControls}>
                  <button
                    type="button"
                    className={extra.smallBtn}
                    disabled={loading || buyerPage.page <= 1}
                    onClick={() =>
                      void loadBuyers(selectedItem, buyerPage.page - 1)
                    }
                  >
                    Previous
                  </button>
                  <span>
                    Page {buyerPage.page} of {pageCount}
                  </span>
                  <button
                    type="button"
                    className={extra.smallBtn}
                    disabled={loading || buyerPage.page >= pageCount}
                    onClick={() =>
                      void loadBuyers(selectedItem, buyerPage.page + 1)
                    }
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}

import React from "react";

export interface Charge {
  description: string;
  qty: number;
  rate: number;
}

export interface InvoiceData {
  invoiceNumber: string;
  guestName: string;
  whatsappNumber: string;
  adults: number;
  children: number;
  checkIn: string;
  checkOut: string;
  charges: Charge[];
  discountType: "FLAT" | "PERCENT";
  discountValue: number;
  advancePaid: number;
  paymentMethod: string;
  upiId: string;
  balanceDueDate: string;
  notes: string;
  terms: string;
}

interface InvoiceTemplateProps {
  data: InvoiceData;
  totalNights: number;
  subtotal: number;
  discountAmount: number;
  grandTotal: number;
  balanceDue: number;
  isFullyPaid: boolean;
  stayType: string;
  qrUrl: string;
}

const formatDate = (dt: string) =>
  dt ? new Date(dt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "—";

const formatTime = (dt: string) => {
  if (!dt) return "—";
  const [, time] = dt.split("T");
  if (!time) return "—";
  const [h, m] = time.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  return `${String(h % 12 || 12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${ampm}`;
};

const formatINR = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export function InvoiceTemplate({
  data,
  totalNights,
  subtotal,
  discountAmount,
  grandTotal,
  balanceDue,
  isFullyPaid,
  stayType,
  qrUrl,
}: InvoiceTemplateProps) {
  const statusLabel = isFullyPaid ? "Fully Paid" : data.advancePaid > 0 ? "Partial" : "Balance Due";

  return (
    <div
      style={{
        width: "1120px",
        background: "#f4f0ea",
        fontFamily: "'Inter', sans-serif",
        color: "#171717",
        borderRadius: "26px",
        overflow: "hidden",
        border: "1px solid rgba(0,0,0,0.06)",
        boxShadow: "0 10px 35px rgba(0,0,0,0.12)",
      }}
    >
      {/* TOPBAR */}
      <div
        style={{
          background: "linear-gradient(135deg, #111111, #1c1c1c, #242424)",
          padding: "26px 30px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "24px",
        }}
      >
        <div style={{ flex: 1 }}>
          <h1
            style={{
              color: "#f7f1e7",
              fontSize: "38px",
              fontWeight: 800,
              letterSpacing: "-1px",
              lineHeight: 1,
              margin: 0,
            }}
          >
            Pyramid Villa
          </h1>
          <span
            style={{
              display: "block",
              marginTop: "10px",
              color: "#c2a87d",
              letterSpacing: "5px",
              fontSize: "11px",
              textTransform: "uppercase",
              fontWeight: 600,
            }}
          >
            By Aurastays
          </span>
          <p
            style={{
              marginTop: "16px",
              color: "rgba(255,255,255,0.7)",
              fontSize: "13px",
              lineHeight: "1.8",
              margin: "16px 0 0 0",
            }}
          >
            Sadapur, Waksai, Dongargaon, Lonavala – 410401, Maharashtra<br />
            +91 91520 20050 &nbsp;•&nbsp; booking@aurastays.com
          </p>
        </div>
        <div
          style={{
            width: "330px",
            background: "linear-gradient(145deg, rgba(255,255,255,0.04), rgba(255,255,255,0.02))",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: "22px",
            padding: "24px",
          }}
        >
          <small
            style={{
              color: "rgba(255,255,255,0.4)",
              textTransform: "uppercase",
              letterSpacing: "4px",
              fontSize: "10px",
              fontWeight: 600,
            }}
          >
            Invoice
          </small>
          <div
            style={{
              color: "white",
              fontSize: "42px",
              fontWeight: 800,
              margin: "12px 0 18px",
              letterSpacing: "-2px",
              lineHeight: 1,
            }}
          >
            #{data.invoiceNumber || "PYV-XXXX"}
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginTop: "12px",
              color: "rgba(255,255,255,0.75)",
              fontSize: "13px",
            }}
          >
            <div>
              <div style={{ opacity: 0.5, marginBottom: "4px" }}>Issue Date</div>
              <strong>{formatDate(data.checkIn || new Date().toISOString())}</strong>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ opacity: 0.5, marginBottom: "4px" }}>Payment</div>
              <strong>{data.paymentMethod || "UPI"}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* CONTENT */}
      <div style={{ padding: "28px" }}>
        {/* Guest info */}
        <div style={{ marginBottom: "26px" }}>
          <div
            style={{
              color: "#8b8478",
              textTransform: "uppercase",
              fontSize: "11px",
              letterSpacing: "4px",
              marginBottom: "12px",
              fontWeight: 600,
            }}
          >
            Guest Information
          </div>
          <div
            style={{
              fontSize: "32px",
              fontWeight: 700,
              color: "#171717",
              marginBottom: "8px",
            }}
          >
            {data.guestName || "Guest Name"}
          </div>
          <div style={{ color: "#7a7368", fontSize: "14px", lineHeight: "1.8" }}>
            +91 {data.whatsappNumber || "XXXXXXXXXX"} &nbsp;•&nbsp; Full Property Booking &nbsp;•&nbsp; {data.adults || 0} Adults · {data.children || 0} Children
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: "16px",
              marginTop: "24px",
            }}
          >
            <div
              style={{
                background: "#fff",
                borderRadius: "18px",
                padding: "18px",
                border: "1px solid #ebe5dc",
                minHeight: "108px",
              }}
            >
              <div
                style={{
                  textTransform: "uppercase",
                  letterSpacing: "3px",
                  color: "#9f978b",
                  fontSize: "10px",
                  marginBottom: "18px",
                  fontWeight: 700,
                }}
              >
                Check-In
              </div>
              <div style={{ fontSize: "20px", fontWeight: 700, color: "#1c1c1c", lineHeight: 1.2 }}>
                {formatDate(data.checkIn)}
              </div>
              <div style={{ color: "#8f877c", marginTop: "8px", fontSize: "13px" }}>
                {formatTime(data.checkIn)}
              </div>
            </div>

            <div
              style={{
                background: "#fff",
                borderRadius: "18px",
                padding: "18px",
                border: "1px solid #ebe5dc",
                minHeight: "108px",
              }}
            >
              <div
                style={{
                  textTransform: "uppercase",
                  letterSpacing: "3px",
                  color: "#9f978b",
                  fontSize: "10px",
                  marginBottom: "18px",
                  fontWeight: 700,
                }}
              >
                Check-Out
              </div>
              <div style={{ fontSize: "20px", fontWeight: 700, color: "#1c1c1c", lineHeight: 1.2 }}>
                {formatDate(data.checkOut)}
              </div>
              <div style={{ color: "#8f877c", marginTop: "8px", fontSize: "13px" }}>
                {formatTime(data.checkOut)}
              </div>
            </div>

            <div
              style={{
                background: "#fff",
                borderRadius: "18px",
                padding: "18px",
                border: "1px solid #ebe5dc",
                minHeight: "108px",
              }}
            >
              <div
                style={{
                  textTransform: "uppercase",
                  letterSpacing: "3px",
                  color: "#9f978b",
                  fontSize: "10px",
                  marginBottom: "18px",
                  fontWeight: 700,
                }}
              >
                Villa Guests
              </div>
              <div style={{ fontSize: "28px", fontWeight: 700, color: "#1c1c1c", lineHeight: 1.2 }}>
                {(data.adults || 0) + (data.children || 0)}
              </div>
              <div style={{ color: "#8f877c", marginTop: "8px", fontSize: "13px" }}>
                Entire Villa Access
              </div>
            </div>

            <div
              style={{
                background: "linear-gradient(145deg, #141414, #222222)",
                borderRadius: "18px",
                padding: "18px",
                border: "none",
                minHeight: "108px",
              }}
            >
              <div
                style={{
                  textTransform: "uppercase",
                  letterSpacing: "3px",
                  color: "rgba(255,255,255,0.4)",
                  fontSize: "10px",
                  marginBottom: "18px",
                  fontWeight: 700,
                }}
              >
                Stay Duration
              </div>
              <div style={{ fontSize: "28px", fontWeight: 700, color: "white", lineHeight: 1.2 }}>
                {totalNights} Night{totalNights !== 1 ? "s" : ""}
              </div>
              <div style={{ color: "#c2a87d", marginTop: "8px", fontSize: "13px" }}>
                {stayType}
              </div>
            </div>
          </div>
        </div>

        {/* MIDDLE LAYOUT */}
        <div
          style={{
            marginTop: "26px",
            display: "grid",
            gridTemplateColumns: "1.5fr 350px",
            gap: "22px",
          }}
        >
          {/* Charges Table */}
          <div>
            <div
              style={{
                color: "#8b8478",
                textTransform: "uppercase",
                fontSize: "11px",
                letterSpacing: "4px",
                marginBottom: "18px",
                fontWeight: 600,
              }}
            >
              Charges Breakdown
            </div>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                background: "white",
                borderRadius: "22px",
                overflow: "hidden",
                border: "1px solid #ebe5dc",
              }}
            >
              <thead>
                <tr style={{ background: "#141414" }}>
                  <th
                    style={{
                      color: "#f5f0e7",
                      textAlign: "left",
                      padding: "18px 22px",
                      fontSize: "11px",
                      textTransform: "uppercase",
                      letterSpacing: "3px",
                      fontWeight: 600,
                    }}
                  >
                    Service / Description
                  </th>
                  <th
                    style={{
                      color: "#f5f0e7",
                      textAlign: "left",
                      padding: "18px 22px",
                      fontSize: "11px",
                      textTransform: "uppercase",
                      letterSpacing: "3px",
                      fontWeight: 600,
                      width: "80px",
                    }}
                  >
                    Qty
                  </th>
                  <th
                    style={{
                      color: "#f5f0e7",
                      textAlign: "left",
                      padding: "18px 22px",
                      fontSize: "11px",
                      textTransform: "uppercase",
                      letterSpacing: "3px",
                      fontWeight: 600,
                      width: "120px",
                    }}
                  >
                    Rate
                  </th>
                  <th
                    style={{
                      color: "#f5f0e7",
                      textAlign: "right",
                      padding: "18px 22px",
                      fontSize: "11px",
                      textTransform: "uppercase",
                      letterSpacing: "3px",
                      fontWeight: 600,
                      width: "150px",
                    }}
                  >
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.charges && data.charges.length > 0 ? (
                  data.charges.map((row, i) => (
                    <tr
                      key={i}
                      style={{
                        borderBottom: i === data.charges.length - 1 ? "none" : "1px solid #ece7df",
                      }}
                    >
                      <td style={{ padding: "22px", color: "#1e1e1e", fontSize: "15px" }}>
                        {row.description}
                      </td>
                      <td style={{ padding: "22px", color: "#1e1e1e", fontSize: "15px" }}>
                        {row.qty}
                      </td>
                      <td style={{ padding: "22px", color: "#1e1e1e", fontSize: "15px" }}>
                        {row.rate === 0 ? "Included" : formatINR(row.rate)}
                      </td>
                      <td
                        style={{
                          padding: "22px",
                          color: "#1e1e1e",
                          fontSize: "15px",
                          fontWeight: 700,
                          textAlign: "right",
                        }}
                      >
                        {row.qty * row.rate === 0 ? "Included" : formatINR(row.qty * row.rate)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} style={{ padding: "22px", textAlign: "center", color: "#8f877c" }}>
                      No charges specified
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Payment Card (QR component) */}
          <div
            style={{
              background: "linear-gradient(145deg, #141414, #202020)",
              borderRadius: "24px",
              padding: "26px",
              color: "white",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div
                style={{
                  color: "rgba(255,255,255,.55)",
                  textTransform: "uppercase",
                  fontSize: "11px",
                  letterSpacing: "3px",
                  marginBottom: "16px",
                  fontWeight: 600,
                }}
              >
                Scan To Pay
              </div>
              <div
                style={{
                  background: "rgba(255,255,255,0.05)",
                  borderRadius: "18px",
                  padding: "16px",
                  textAlign: "center",
                  border: "1px solid rgba(255,255,255,0.06)",
                }}
              >
                {qrUrl ? (
                  <img
                    src={qrUrl}
                    alt="UPI QR"
                    crossOrigin="anonymous"
                    style={{
                      width: "180px",
                      height: "180px",
                      borderRadius: "12px",
                      background: "white",
                      padding: "10px",
                      display: "inline-block",
                      border: "none",
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: "180px",
                      height: "180px",
                      borderRadius: "12px",
                      background: "rgba(255,255,255,0.05)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "11px",
                      color: "rgba(255,255,255,0.4)",
                      margin: "0 auto",
                    }}
                  >
                    Configure UPI ID
                  </div>
                )}
                {data.upiId && (
                  <div style={{ marginTop: "14px", fontSize: "13px", color: "rgba(255,255,255,0.72)", wordBreak: "break-all" }}>
                    UPI ID: <strong>{data.upiId}</strong>
                  </div>
                )}
                <div style={{ marginTop: "10px", fontSize: "28px", fontWeight: 800, color: "#e3b66b" }}>
                  {formatINR(balanceDue)} Due
                </div>
                <div style={{ display: "flex", gap: "10px", justifyContent: "center", marginTop: "18px", flexWrap: "wrap" }}>
                  <div style={{ background: "white", color: "#111", padding: "8px 14px", borderRadius: "999px", fontSize: "12px", fontWeight: 600 }}>
                    UPI / QR
                  </div>
                  <span style={{ fontSize: "11px", alignSelf: "center", opacity: 0.5 }}>Instant Safe Pay</span>
                </div>
              </div>
            </div>
            <div
              style={{
                marginTop: "16px",
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.06)",
                borderRadius: "16px",
                padding: "16px",
                color: "rgba(255,255,255,0.7)",
                fontSize: "12px",
                lineHeight: "1.7",
              }}
            >
              Payment confirmation will be shared instantly after successful transfer. Kindly share transaction screenshot with management.
            </div>
          </div>
        </div>

        {/* BOTTOM LAYOUT */}
        <div
          style={{
            marginTop: "24px",
            display: "grid",
            gridTemplateColumns: "1fr 420px",
            gap: "22px",
          }}
        >
          {/* Terms & Conditions */}
          <div
            style={{
              background: "#f7f3ed",
              borderRadius: "24px",
              border: "1px solid #e8dfd3",
              padding: "26px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div
                style={{
                  color: "#8b8478",
                  textTransform: "uppercase",
                  fontSize: "11px",
                  letterSpacing: "4px",
                  marginBottom: "12px",
                  fontWeight: 600,
                }}
              >
                Terms & Conditions
              </div>
              <ul style={{ paddingLeft: "18px", margin: "14px 0 0 0" }}>
                {data.terms
                  ? data.terms.split("\n").filter(Boolean).map((term, i) => (
                      <li key={i} style={{ marginBottom: "10px", color: "#6d665c", lineHeight: "1.6", fontSize: "13px" }}>
                        {term}
                      </li>
                    ))
                  : (
                    <>
                      <li style={{ marginBottom: "10px", color: "#6d665c", lineHeight: "1.6", fontSize: "13px" }}>Security deposit is refundable after successful checkout inspection.</li>
                      <li style={{ marginBottom: "10px", color: "#6d665c", lineHeight: "1.6", fontSize: "13px" }}>Outside guests are strictly not allowed inside the villa premises.</li>
                      <li style={{ marginBottom: "10px", color: "#6d665c", lineHeight: "1.6", fontSize: "13px" }}>Booking is non-refundable — no refunds for cancellation or early checkout.</li>
                    </>
                  )}
              </ul>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: "32px", alignItems: "flex-end" }}>
              <div>
                <strong style={{ fontSize: "14px", color: "#2d251a" }}>Pyramid Villa Management</strong>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ width: "120px", borderTop: "1px solid #787066", marginBottom: "8px" }}></div>
                <small style={{ color: "#8b8478", textTransform: "uppercase", letterSpacing: "2px", fontSize: "10px", fontWeight: 600 }}>
                  Authorized Signature
                </small>
              </div>
            </div>
          </div>

          {/* Payment Summary */}
          <div
            style={{
              background: "linear-gradient(145deg, #151515, #202020)",
              borderRadius: "24px",
              padding: "28px",
              color: "white",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "24px",
              }}
            >
              <h2 style={{ fontSize: "24px", fontWeight: 700, margin: 0 }}>Payment Summary</h2>
              <div
                style={{
                  background: isFullyPaid
                    ? "rgba(16, 185, 129, 0.14)"
                    : data.advancePaid > 0
                    ? "rgba(245, 158, 11, 0.14)"
                    : "rgba(239, 68, 68, 0.14)",
                  border: isFullyPaid
                    ? "1px solid rgba(16, 185, 129, 0.25)"
                    : data.advancePaid > 0
                    ? "1px solid rgba(245, 158, 11, 0.25)"
                    : "1px solid rgba(239, 68, 68, 0.25)",
                  color: isFullyPaid ? "#34d399" : data.advancePaid > 0 ? "#fbbf24" : "#f87171",
                  padding: "8px 14px",
                  borderRadius: "999px",
                  fontSize: "11px",
                  textTransform: "uppercase",
                  letterSpacing: "2px",
                  fontWeight: 700,
                }}
              >
                {statusLabel}
              </div>
            </div>

            <div style={{ maxHeight: "180px", overflowY: "auto" }}>
              {/* Core charges breakdown list */}
              {data.charges && data.charges.map((row, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: "14px",
                    paddingBottom: "14px",
                    borderBottom: "1px solid rgba(255,255,255,0.06)",
                    color: "rgba(255,255,255,0.8)",
                    fontSize: "14px",
                  }}
                >
                  <span>{row.description}</span>
                  <strong>{row.qty * row.rate === 0 ? "Included" : formatINR(row.qty * row.rate)}</strong>
                </div>
              ))}

              {/* Subtotal */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: "14px",
                  paddingBottom: "14px",
                  borderBottom: "1px solid rgba(255,255,255,0.06)",
                  color: "rgba(255,255,255,0.8)",
                  fontSize: "14px",
                }}
              >
                <span>Charges Subtotal</span>
                <strong>{formatINR(subtotal)}</strong>
              </div>

              {/* Discount if present */}
              {discountAmount > 0 && (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: "14px",
                    paddingBottom: "14px",
                    borderBottom: "1px solid rgba(255,255,255,0.06)",
                    color: "#f87171",
                    fontSize: "14px",
                  }}
                >
                  <span>Discount ({data.discountType === "PERCENT" ? `${data.discountValue}%` : "FLAT"})</span>
                  <strong>- {formatINR(discountAmount)}</strong>
                </div>
              )}

              {/* Advance Paid */}
              {data.advancePaid > 0 && (
                <div
                  style={{
                    display: "flex",
                    marginBottom: "14px",
                    paddingBottom: "14px",
                    borderBottom: "1px solid rgba(255,255,255,0.06)",
                    color: "#34d399",
                    fontSize: "14px",
                    justifyContent: "space-between",
                  }}
                >
                  <span>Advance Received</span>
                  <strong>- {formatINR(data.advancePaid)}</strong>
                </div>
              )}
            </div>

            {/* Final Balance Due Display */}
            <div style={{ marginTop: "20px" }}>
              <div style={{ color: "rgba(255,255,255,0.7)", fontSize: "14px" }}>
                {isFullyPaid ? "Total Paid" : "Balance Due Amount"}
              </div>
              <h1
                style={{
                  color: "#e3b66b",
                  fontSize: "48px",
                  fontWeight: 800,
                  marginTop: "6px",
                  letterSpacing: "-1px",
                  margin: "6px 0 0 0",
                  lineHeight: 1.1,
                }}
              >
                {formatINR(isFullyPaid ? grandTotal : balanceDue)}
              </h1>
            </div>

            {data.notes && (
              <div
                style={{
                  marginTop: "16px",
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.05)",
                  borderRadius: "12px",
                  padding: "12px",
                  color: "rgba(255,255,255,0.65)",
                  fontSize: "12px",
                  lineHeight: "1.6",
                }}
              >
                <strong>Admin Notes:</strong> {data.notes}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

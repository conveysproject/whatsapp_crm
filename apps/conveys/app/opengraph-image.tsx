import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Conveys Information Technology — Web Development, Mobile Apps, WhatsApp CRM & AI Solutions";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          background: "linear-gradient(135deg, #081B33 0%, #0B3B78 55%, #081B33 100%)",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          justifyContent: "center",
          padding: "72px 80px",
          fontFamily: "system-ui, sans-serif",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            right: "40px",
            top: "20px",
            width: "520px",
            height: "520px",
            background: "radial-gradient(circle, rgba(14,165,233,0.28) 0%, transparent 70%)",
            borderRadius: "50%",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: "10px",
            bottom: "-80px",
            width: "380px",
            height: "380px",
            background: "radial-gradient(circle, rgba(29,78,216,0.22) 0%, transparent 70%)",
            borderRadius: "50%",
          }}
        />

        <div style={{ display: "flex", alignItems: "center", marginBottom: "34px" }}>
          <div
            style={{
              width: "54px",
              height: "54px",
              background: "linear-gradient(135deg, #0EA5E9, #1D4ED8)",
              borderRadius: "14px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginRight: "16px",
              boxShadow: "0 0 32px rgba(14,165,233,0.45)",
            }}
          >
            <div style={{ color: "white", fontSize: "28px", fontWeight: "800", lineHeight: 1 }}>C</div>
          </div>
          <div style={{ color: "#cbd5e1", fontSize: "20px", fontWeight: "700", letterSpacing: "0.02em" }}>
            Conveys Information Technology
          </div>
        </div>

        <div
          style={{
            color: "white",
            fontSize: "56px",
            fontWeight: "800",
            lineHeight: "1.1",
            maxWidth: "860px",
            marginBottom: "22px",
            letterSpacing: "-0.025em",
          }}
        >
          Digital Products Engineered for Business Growth
        </div>

        <div
          style={{
            color: "#94a3b8",
            fontSize: "22px",
            maxWidth: "740px",
            marginBottom: "44px",
            lineHeight: "1.5",
          }}
        >
          Web Engineering · Mobile Apps · WhatsApp CRM · AI Solutions
        </div>

        <div style={{ display: "flex", gap: "12px" }}>
          {["Mumbai, India", "50+ Projects", "100+ Clients", "Fixed Pricing"].map((label) => (
            <div
              key={label}
              style={{
                background: "rgba(14,165,233,0.14)",
                border: "1px solid rgba(56,189,248,0.35)",
                color: "#bae6fd",
                padding: "9px 20px",
                borderRadius: "100px",
                fontSize: "15px",
                fontWeight: "600",
              }}
            >
              {label}
            </div>
          ))}
        </div>

        <div
          style={{
            position: "absolute",
            bottom: "48px",
            right: "80px",
            background: "#2563EB",
            color: "white",
            padding: "10px 28px",
            borderRadius: "100px",
            fontSize: "16px",
            fontWeight: "700",
            letterSpacing: "0.02em",
          }}
        >
          conveys.in
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}

"use client";

import { useEffect } from "react";

/**
 * Сбой в самом корневом layout: стили и шрифты сайта недоступны, поэтому всё инлайном,
 * системный шрифт, два языка сразу.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          justifyContent: "center",
          gap: 16,
          padding: "0 24px",
          background: "#2b0d1a",
          color: "#f6e7d8",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <title>Reverse Arrow</title>
        <h1 style={{ fontSize: "clamp(2rem, 8vw, 3.5rem)", margin: 0 }}>Server rage-quit.</h1>
        <p style={{ fontSize: 18, margin: 0, maxWidth: 420 }}>
          Back soon. / Сервер закрыл игру. Мы уже чиним.
        </p>
        <button
          type="button"
          onClick={() => retry()}
          style={{
            background: "#e98aa0",
            color: "#2b0d1a",
            border: 0,
            borderRadius: 999,
            padding: "12px 24px",
            fontSize: 16,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Try again / Ещё раз
        </button>
      </body>
    </html>
  );
}

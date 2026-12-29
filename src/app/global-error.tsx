"use client";

// Replaces the root layout, so no translations or styles are available here.
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="az">
      <body style={{ fontFamily: "system-ui, sans-serif", textAlign: "center", padding: "20vh 1rem", background: "#fbf9f5" }}>
        <h1>Xəta baş verdi</h1>
        <p>Something went wrong. / Что-то пошло не так.</p>
        <button type="button" onClick={reset} style={{ padding: "0.75rem 1.5rem", borderRadius: 999, border: 0, background: "#1c5038", color: "#fff" }}>
          Yenidən cəhd edin
        </button>
      </body>
    </html>
  );
}

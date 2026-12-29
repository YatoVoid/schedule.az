"use client";

import Form from "next/form";
import { requestScroll } from "@/lib/smooth-scroll";

export function SearchForm({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <Form
      action="/"
      scroll={false}
      className={className}
      onSubmit={(e) => {
        const fields = [...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v)]);
        requestScroll("results", new URLSearchParams(fields).toString());
      }}
    >
      {children}
    </Form>
  );
}

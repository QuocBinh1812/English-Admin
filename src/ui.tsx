import type { ReactNode } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { messageOf } from "./lib";

export function PageHeader({ title, lead, children }: { title: string; lead?: string; children?: ReactNode }) {
  return (
    <header className="heading">
      <div>
        <h1>{title}</h1>
        {lead && <p className="lead">{lead}</p>}
      </div>
      {children && <div className="actions">{children}</div>}
    </header>
  );
}

export function QueryState<T>({ query, children }: { query: UseQueryResult<T>; children: ReactNode }) {
  if (query.isPending) return <p className="muted">Đang tải…</p>;
  if (query.isError) {
    return (
      <p className="error">
        {messageOf(query.error)}{" "}
        <button type="button" className="outline" onClick={() => query.refetch()}>
          Thử lại
        </button>
      </p>
    );
  }
  return <>{children}</>;
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "green" | "amber" | "blue" }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}

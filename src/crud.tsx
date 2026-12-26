import { useMemo, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "./api";
import { fold, messageOf } from "./lib";
import { PageHeader, QueryState } from "./ui";

export type Draft = Record<string, string | boolean>;

export interface Field {
  name: string;
  label: string;
  kind?: "text" | "textarea" | "number" | "select" | "checkbox" | "lines";
  options?: { value: string; label: string }[];
  placeholder?: string;
  hint?: string;
  required?: boolean;
  /** Only editable while creating (e.g. the slug). */
  createOnly?: boolean;
}

export interface Column<T> {
  label: string;
  render: (row: T) => ReactNode;
  width?: string;
}

export interface CrudConfig<T> {
  title: string;
  lead: string;
  queryKey: readonly unknown[];
  listPath: string;
  createPath?: string;
  itemPath: (row: T) => string;
  rowId: (row: T) => string;
  rowLabel: (row: T) => string;
  columns: Column<T>[];
  fields: Field[];
  empty: () => Draft;
  toDraft: (row: T) => Draft;
  toBody: (draft: Draft, creating: boolean) => unknown;
  searchText?: (row: T) => string;
  /** Return a reason to block deleting, or null to allow it. */
  deleteBlocked?: (row: T) => string | null;
  newLabel?: string;
}

export function linesToText(lines: string[]) {
  return lines.join("\n");
}

export function textToLines(text: string) {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export function CrudPage<T>({ config }: { config: CrudConfig<T> }) {
  const client = useQueryClient();
  const list = useQuery({ queryKey: config.queryKey, queryFn: () => apiGet<T[]>(config.listPath) });
  const [selected, setSelected] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<Draft>(config.empty);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const rows = useMemo(() => {
    const items = list.data ?? [];
    const terms = fold(query).split(/\s+/).filter(Boolean);
    if (!terms.length || !config.searchText) return items;
    return items.filter((row) => {
      const haystack = fold(config.searchText!(row));
      return terms.every((term) => haystack.includes(term));
    });
  }, [list.data, query, config]);

  const current = list.data?.find((row) => config.rowId(row) === selected) ?? null;
  const open = creating || current !== null;

  function pick(row: T) {
    setCreating(false);
    setSelected(config.rowId(row));
    setDraft(config.toDraft(row));
    setNotice("");
    setError("");
  }

  function startNew() {
    setSelected(null);
    setCreating(true);
    setDraft(config.empty());
    setNotice("");
    setError("");
  }

  function close() {
    setSelected(null);
    setCreating(false);
    setNotice("");
    setError("");
  }

  const save = useMutation({
    mutationFn: async () => {
      const body = config.toBody(draft, creating);
      if (creating) {
        if (!config.createPath) throw new Error("create disabled");
        return apiSend<Record<string, string>>(config.createPath, "POST", body);
      }
      return apiSend<Record<string, string>>(config.itemPath(current as T), "PATCH", body);
    },
    onSuccess: async (result) => {
      await client.invalidateQueries({ queryKey: config.queryKey });
      if (creating) {
        const id = result.id ?? result.slug ?? null;
        setCreating(false);
        setSelected(id);
        setNotice("Đã thêm.");
      } else {
        setNotice("Đã lưu.");
      }
      setError("");
    },
    onError: (err) => {
      setNotice("");
      setError(messageOf(err));
    },
  });

  const remove = useMutation({
    mutationFn: (row: T) => apiSend(config.itemPath(row), "DELETE"),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: config.queryKey });
      close();
      setNotice("Đã xóa.");
    },
    onError: (err) => setError(messageOf(err)),
  });

  const blocked = current && config.deleteBlocked ? config.deleteBlocked(current) : null;

  return (
    <>
      <PageHeader title={config.title} lead={config.lead}>
        {config.createPath && (
          <button type="button" onClick={startNew}>
            {config.newLabel ?? "Thêm mới"}
          </button>
        )}
      </PageHeader>

      <QueryState query={list}>
        <div className={open ? "split" : ""}>
          <section className="panel">
            <div className="toolbar">
              {config.searchText && (
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm…" aria-label="Tìm" />
              )}
              <span className="muted">
                {rows.length}/{list.data?.length ?? 0}
              </span>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    {config.columns.map((column) => (
                      <th key={column.label} style={column.width ? { width: column.width } : undefined}>
                        {column.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr
                      key={config.rowId(row)}
                      className={config.rowId(row) === selected ? "active" : ""}
                      onClick={() => pick(row)}
                    >
                      {config.columns.map((column) => (
                        <td key={column.label}>{column.render(row)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {!rows.length && <p className="empty">Không có mục nào.</p>}
            </div>
          </section>

          {open && (
            <form
              className="panel form"
              onSubmit={(event) => {
                event.preventDefault();
                save.mutate();
              }}
            >
              <div className="row between">
                <strong>{creating ? config.newLabel ?? "Thêm mới" : config.rowLabel(current as T)}</strong>
                <button type="button" className="ghost" onClick={close}>
                  Đóng
                </button>
              </div>
              {config.fields.map((field) => (
                <FieldInput
                  key={field.name}
                  field={field}
                  value={draft[field.name]}
                  disabled={field.createOnly && !creating}
                  onChange={(value) => setDraft((prev) => ({ ...prev, [field.name]: value }))}
                />
              ))}
              {notice && <p className="notice">{notice}</p>}
              {error && <p className="error">{error}</p>}
              <div className="actions">
                <button type="submit" disabled={save.isPending}>
                  {creating ? "Thêm" : "Lưu"}
                </button>
                {!creating && current && (
                  <button
                    type="button"
                    className="danger"
                    disabled={remove.isPending || blocked !== null}
                    title={blocked ?? undefined}
                    onClick={() => {
                      if (window.confirm(`Xóa “${config.rowLabel(current)}”?`)) remove.mutate(current);
                    }}
                  >
                    Xóa
                  </button>
                )}
              </div>
              {blocked && <p className="hint">{blocked}</p>}
            </form>
          )}
        </div>
      </QueryState>
      {!open && notice && <p className="notice">{notice}</p>}
    </>
  );
}

function FieldInput({
  field,
  value,
  disabled,
  onChange,
}: {
  field: Field;
  value: string | boolean | undefined;
  disabled?: boolean;
  onChange: (value: string | boolean) => void;
}) {
  const kind = field.kind ?? "text";
  if (kind === "checkbox") {
    return (
      <label className="check">
        <input type="checkbox" checked={value === true} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
        {field.label}
      </label>
    );
  }
  const text = typeof value === "string" ? value : "";
  return (
    <label>
      {field.label}
      {kind === "select" ? (
        <select value={text} disabled={disabled} onChange={(event) => onChange(event.target.value)}>
          {field.options?.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : kind === "textarea" || kind === "lines" ? (
        <textarea
          value={text}
          disabled={disabled}
          rows={kind === "lines" ? 10 : 3}
          placeholder={field.placeholder}
          required={field.required}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <input
          type={kind === "number" ? "number" : "text"}
          value={text}
          disabled={disabled}
          placeholder={field.placeholder}
          required={field.required}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {field.hint && <span className="hint">{field.hint}</span>}
    </label>
  );
}

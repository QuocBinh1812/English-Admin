import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "../api";
import { formatDate, messageOf } from "../lib";
import { PageHeader, QueryState } from "../ui";

interface PostRow {
  id: string;
  userId: string;
  authorName: string;
  body: string;
  createdAt: string;
}

export function PostsPage() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["admin", "posts"], queryFn: () => apiGet<PostRow[]>("/admin/posts") });
  const [error, setError] = useState("");

  const remove = useMutation({
    mutationFn: (id: string) => apiSend(`/admin/posts/${id}`, "DELETE"),
    onSuccess: async () => {
      setError("");
      await client.invalidateQueries({ queryKey: ["admin", "posts"] });
    },
    onError: (err) => setError(messageOf(err)),
  });

  return (
    <>
      <PageHeader title="Cộng đồng" lead="Bài viết học viên đăng trong mục Cộng đồng. Xóa bài vi phạm tại đây." />
      {error && <p className="error">{error}</p>}
      <QueryState query={query}>
        <section className="panel">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th style={{ width: "10rem" }}>Người viết</th>
                  <th>Nội dung</th>
                  <th style={{ width: "9rem" }}>Lúc đăng</th>
                  <th style={{ width: "5rem" }} />
                </tr>
              </thead>
              <tbody>
                {query.data?.map((post) => (
                  <tr key={post.id}>
                    <td>
                      <strong>{post.authorName}</strong>
                      <div className="muted">
                        <code>{post.userId}</code>
                      </div>
                    </td>
                    <td className="wrap">{post.body}</td>
                    <td>{formatDate(post.createdAt)}</td>
                    <td>
                      <button
                        type="button"
                        className="danger small"
                        disabled={remove.isPending}
                        onClick={() => {
                          if (window.confirm("Xóa bài viết này?")) remove.mutate(post.id);
                        }}
                      >
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!query.data?.length && <p className="empty">Chưa có bài viết.</p>}
          </div>
        </section>
      </QueryState>
    </>
  );
}

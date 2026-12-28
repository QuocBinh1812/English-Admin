import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "../api";
import { formatDate, messageOf } from "../lib";
import { PageHeader, QueryState } from "../ui";

interface Named {
  id: string;
  userName: string;
  createdAt: string;
  lesson: { id: string; slug: string; title: string } | null;
}
interface CommentRow extends Named {
  body: string;
  parentId: string | null;
}
interface ReportRow extends Named {
  reason: "text" | "translation" | "timing" | "other";
  note: string;
  sentence: { number: number; text: string; translationVi: string } | null;
}

const REASONS: Record<ReportRow["reason"], string> = { text: "Sai chữ", translation: "Dịch sai", timing: "Lệch tiếng", other: "Lỗi khác" };

function useRows<T>(kind: "lesson-reports" | "lesson-comments") {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["admin", kind], queryFn: () => apiGet<T[]>(`/admin/${kind}`) });
  const remove = useMutation({
    mutationFn: (id: string) => apiSend(`/admin/${kind}/${encodeURIComponent(id)}`, "DELETE"),
    onSuccess: () => client.invalidateQueries({ queryKey: ["admin", kind] }),
  });
  return { query, remove };
}

export function LessonTalkPage() {
  const reports = useRows<ReportRow>("lesson-reports");
  const comments = useRows<CommentRow>("lesson-comments");
  const error = reports.remove.error ?? comments.remove.error;

  return (
    <>
      <PageHeader title="Góp ý bài học" lead="Lỗi học viên báo ở từng câu và bình luận dưới bài Shadowing. Sửa câu trong mục Bài học, rồi bấm Đã sửa." />
      {error && <p className="error">{messageOf(error)}</p>}
      <QueryState query={reports.query}>
        <section className="panel">
          <h2>Báo lỗi ({reports.query.data?.length ?? 0})</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th style={{ width: "7rem" }}>Lỗi</th>
                  <th>Câu</th>
                  <th style={{ width: "14rem" }}>Bài</th>
                  <th style={{ width: "10rem" }}>Người báo</th>
                  <th style={{ width: "6rem" }} />
                </tr>
              </thead>
              <tbody>
                {reports.query.data?.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <strong>{REASONS[row.reason]}</strong>
                    </td>
                    <td className="wrap">
                      {row.sentence ? `${row.sentence.number}. ${row.sentence.text}` : "Câu này không còn trong bài."}
                      {row.sentence?.translationVi && <div className="muted">{row.sentence.translationVi}</div>}
                      {row.note && <div>Ghi thêm: {row.note}</div>}
                    </td>
                    <td className="wrap">{row.lesson?.title ?? "Bài đã xóa"}</td>
                    <td>
                      {row.userName}
                      <div className="muted">{formatDate(row.createdAt)}</div>
                    </td>
                    <td>
                      <button type="button" className="small" disabled={reports.remove.isPending} onClick={() => reports.remove.mutate(row.id)}>
                        Đã sửa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!reports.query.data?.length && <p className="empty">Chưa có ai báo lỗi.</p>}
          </div>
        </section>
      </QueryState>
      <QueryState query={comments.query}>
        <section className="panel">
          <h2>Bình luận mới nhất</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th style={{ width: "10rem" }}>Người viết</th>
                  <th>Nội dung</th>
                  <th style={{ width: "14rem" }}>Bài</th>
                  <th style={{ width: "5rem" }} />
                </tr>
              </thead>
              <tbody>
                {comments.query.data?.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.userName}</strong>
                      <div className="muted">{formatDate(row.createdAt)}</div>
                    </td>
                    <td className="wrap">
                      {row.parentId && <span className="muted">Trả lời: </span>}
                      {row.body}
                    </td>
                    <td className="wrap">{row.lesson?.title ?? "Bài đã xóa"}</td>
                    <td>
                      <button
                        type="button"
                        className="danger small"
                        disabled={comments.remove.isPending}
                        onClick={() => {
                          if (window.confirm("Xóa bình luận này và các câu trả lời của nó?")) comments.remove.mutate(row.id);
                        }}
                      >
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!comments.query.data?.length && <p className="empty">Chưa có bình luận.</p>}
          </div>
        </section>
      </QueryState>
    </>
  );
}

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "../api";
import { formatDate, messageOf } from "../lib";
import { PageHeader, QueryState } from "../ui";

interface Proposal {
  id: string;
  text: string;
  createdAt: string;
  userName: string;
  title: string;
  vi: string;
  answer: string;
}

const KEY = ["admin", "writing-proposals"];

export function WritingProposalsPage() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: KEY, queryFn: () => apiGet<Proposal[]>("/admin/writing-proposals") });
  const decide = useMutation({
    mutationFn: ({ id, accept }: { id: string; accept: boolean }) => (accept ? apiSend(`/admin/writing-proposals/${encodeURIComponent(id)}/accept`, "POST") : apiSend(`/admin/writing-proposals/${encodeURIComponent(id)}`, "DELETE")),
    onSettled: () => client.invalidateQueries({ queryKey: KEY }),
  });

  return (
    <>
      <PageHeader title="Góp ý câu dịch" lead="Câu học viên cho là cũng đúng trong phần Luyện viết. Câu được nhận sẽ thành đáp án đúng cho mọi người." />
      {decide.error && <p className="error">{messageOf(decide.error)}</p>}
      <QueryState query={query}>
        <section className="panel">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Câu tiếng Việt</th>
                  <th>Câu của học viên</th>
                  <th>Đáp án đang có</th>
                  <th style={{ width: "10rem" }}>Người gửi</th>
                  <th style={{ width: "11rem" }} />
                </tr>
              </thead>
              <tbody>
                {query.data?.map((row) => (
                  <tr key={row.id}>
                    <td className="wrap">
                      {row.vi}
                      <div className="muted">{row.title}</div>
                    </td>
                    <td className="wrap">
                      <strong>{row.text}</strong>
                    </td>
                    <td className="wrap">{row.answer}</td>
                    <td>
                      {row.userName}
                      <div className="muted">{formatDate(row.createdAt)}</div>
                    </td>
                    <td>
                      <button type="button" className="small" disabled={decide.isPending} onClick={() => decide.mutate({ id: row.id, accept: true })}>
                        Nhận
                      </button>{" "}
                      <button type="button" className="danger small" disabled={decide.isPending} onClick={() => decide.mutate({ id: row.id, accept: false })}>
                        Từ chối
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!query.data?.length && <p className="empty">Chưa có góp ý nào.</p>}
          </div>
        </section>
      </QueryState>
    </>
  );
}

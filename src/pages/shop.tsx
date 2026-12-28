import { CrudPage, type CrudConfig } from "../crud";
import { Badge } from "../ui";

type Kind = "frame" | "background" | "item" | "pet" | "house" | "decor";

interface ShopRow {
  id: string;
  kind: Kind;
  name: string;
  description: string;
  price: number;
  style: string | null;
  imageUrl: string | null;
  energy: number;
  boostMinutes: number;
  limit: number;
  active: boolean;
  sortOrder: number;
  owners: number;
}

const KINDS: Record<Kind, string> = { frame: "Khung avatar", background: "Hình nền", item: "Vật phẩm", pet: "Thú", house: "Nhà cho thú", decor: "Trang trí đảo" };
const onIsland = (kind: unknown) => kind === "pet" || kind === "house" || kind === "decor";

/** Drawings that ship with the learner app (features/economy/frames.tsx and scenes.tsx, features/pets/world/models.ts). */
const STYLES = [
  { value: "", label: "Không, dùng link ảnh" },
  { value: "leaf", label: "Khung: lá non" },
  { value: "wave", label: "Khung: sóng biển" },
  { value: "ember", label: "Khung: lửa trại" },
  { value: "frost", label: "Khung: tinh thể băng" },
  { value: "galaxy", label: "Khung: dải ngân hà" },
  { value: "crown", label: "Khung: vương miện" },
  { value: "blossom", label: "Khung và hình nền: hoa đào" },
  { value: "lantern", label: "Khung và hình nền: đèn lồng; Đảo: đèn vườn" },
  { value: "dawn", label: "Hình nền: đồi bình minh" },
  { value: "bamboo", label: "Hình nền: rừng tre" },
  { value: "sea", label: "Hình nền: biển đêm trăng" },
  { value: "space", label: "Hình nền: trạm vũ trụ" },
  { value: "dark-horse", label: "Thú: Dark horse" },
  { value: "mushroom", label: "Nhà: nấm" },
  { value: "pumpkin", label: "Nhà: bí ngô" },
  { value: "stable", label: "Nhà: chuồng trăng sao" },
  { value: "igloo", label: "Nhà: lều tuyết" },
  { value: "fence", label: "Đảo: hàng rào" },
  { value: "flowers", label: "Đảo: luống hoa" },
  { value: "pinwheel", label: "Đảo: chong chóng" },
  { value: "bench", label: "Đảo: ghế gỗ" },
  { value: "picnic", label: "Đảo: thảm dã ngoại" },
  { value: "arch", label: "Đảo: cổng hoa" },
  { value: "trampoline", label: "Đảo: bạt nhún" },
  { value: "gramophone", label: "Đảo: máy hát" },
  { value: "swing", label: "Đảo: xích đu" },
  { value: "windmill", label: "Đảo: cối xay gió" },
  { value: "fountain", label: "Đảo: đài phun nước" },
  { value: "balloon", label: "Đảo: khinh khí cầu" },
];

function effect(row: ShopRow) {
  if (row.kind !== "item") return row.imageUrl ? "Ảnh riêng" : row.style;
  return [row.energy && `+${row.energy} năng lượng`, row.boostMinutes && `Siêu KN ${row.boostMinutes} phút`].filter(Boolean).join(", ");
}

const shop: CrudConfig<ShopRow> = {
  title: "Cửa hàng",
  lead: "Những món học viên đổi bằng xu. Món đã có người mua thì không xóa được, chỉ ẩn khỏi cửa hàng.",
  queryKey: ["admin", "shop"],
  listPath: "/admin/shop",
  createPath: "/admin/shop",
  itemPath: (row) => `/admin/shop/${row.id}`,
  rowId: (row) => row.id,
  rowLabel: (row) => row.name,
  newLabel: "Thêm món",
  searchText: (row) => `${row.name} ${row.id} ${KINDS[row.kind]}`,
  columns: [
    { label: "#", render: (row) => row.sortOrder, width: "3rem" },
    {
      label: "Tên",
      render: (row) => (
        <span className="row">
          <strong>{row.name}</strong>
          {!row.active && <Badge tone="amber">Đang ẩn</Badge>}
        </span>
      ),
    },
    { label: "Loại", render: (row) => KINDS[row.kind] },
    { label: "Giá (xu)", render: (row) => row.price.toLocaleString("vi-VN"), width: "5rem" },
    { label: "Mẫu / tác dụng", render: effect },
    { label: "Đã mua", render: (row) => row.owners, width: "5rem" },
  ],
  fields: [
    { name: "id", label: "Mã", placeholder: "vd: frame-tet", createOnly: true, required: true, hint: "Chữ thường, số, dấu gạch ngang. Không đổi được sau khi tạo." },
    { name: "kind", label: "Loại", kind: "select", options: Object.entries(KINDS).map(([value, label]) => ({ value, label })) },
    { name: "name", label: "Tên", required: true },
    { name: "description", label: "Mô tả", kind: "textarea" },
    { name: "price", label: "Giá (xu)", kind: "number", required: true },
    { name: "style", label: "Mẫu có sẵn", kind: "select", options: STYLES, hint: "Chọn mẫu đúng với loại. Thú, nhà và đồ trang trí đảo bắt buộc có mẫu." },
    { name: "limit", label: "Mỗi người mua tối đa", kind: "number", hint: "Cho nhà và đồ trang trí đảo, từ 1 đến 50." },
    {
      name: "imageUrl",
      label: "Link ảnh (https)",
      placeholder: "https://…",
      hint: "Có link thì dùng ảnh này thay cho mẫu. Khung cần ảnh PNG vuông, nền trong suốt, trống ở giữa.",
    },
    { name: "energy", label: "Cộng năng lượng", kind: "number", hint: "Cho vật phẩm." },
    { name: "boostMinutes", label: "Số phút Siêu KN", kind: "number", hint: "Cho vật phẩm." },
    { name: "sortOrder", label: "Thứ tự", kind: "number" },
    { name: "active", label: "Đang bán", kind: "checkbox" },
  ],
  empty: () => ({ id: "", kind: "frame", name: "", description: "", price: "", style: "", imageUrl: "", energy: "0", boostMinutes: "0", limit: "1", sortOrder: "100", active: true }),
  toDraft: (row) => ({
    id: row.id,
    kind: row.kind,
    name: row.name,
    description: row.description,
    price: String(row.price),
    style: row.style ?? "",
    imageUrl: row.imageUrl ?? "",
    energy: String(row.energy),
    boostMinutes: String(row.boostMinutes),
    limit: String(row.limit),
    sortOrder: String(row.sortOrder),
    active: row.active,
  }),
  toBody: (draft, creating) => {
    const item = draft.kind === "item";
    return {
      ...(creating ? { id: String(draft.id).trim() } : {}),
      kind: draft.kind,
      name: draft.name,
      description: draft.description,
      price: Number(draft.price),
      style: item ? null : draft.style || null,
      imageUrl: item || onIsland(draft.kind) ? null : String(draft.imageUrl).trim() || null,
      energy: item ? Number(draft.energy) : 0,
      boostMinutes: item ? Number(draft.boostMinutes) : 0,
      limit: draft.kind === "house" || draft.kind === "decor" ? Number(draft.limit) : 1,
      sortOrder: Number(draft.sortOrder),
      active: draft.active === true,
    };
  },
  deleteBlocked: (row) => (row.owners ? `Đã có ${row.owners} học viên mua món này. Bỏ chọn “Đang bán” để ẩn.` : null),
};

export function ShopPage() {
  return <CrudPage config={shop} />;
}

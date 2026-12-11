# Hướng dẫn AI Skills & Quy trình SDLC (`open-sdlc-skills`)

Repository **Hoc_Hanh** tích hợp sẵn bộ skill **open-sdlc-skills** (tại [`.agents/skills/open-sdlc-skills/`](.agents/skills/open-sdlc-skills/README.md), bản quyền Apache 2.0 của FootprintAI) kết hợp với quy trình phát triển TDD/Superpowers để đảm bảo mọi thay đổi trên mã nguồn, nội dung và GitHub Project đều có bằng chứng kiểm chứng rõ ràng.

---

## 1. Cấu trúc Skills trong Repository

```text
.agents/skills/open-sdlc-skills/
├── _shared/              # Quy ước dùng chung: labels.md, tracker.md, estimates.md, verification.md
├── product/              # /product-define — Viết PRD & User Stories
├── architect/            # /architect-design — Thiết kế hệ thống & contract
├── pm/                   # /pm-sprint-delivery — Chia Sprint & quản lý Umbrella Issue
├── scrum/                # /scrum-master — Theo dõi tiến độ từ bằng chứng (commits/CI/PR)
├── engineer/             # /engineer-implement — Triển khai test-first theo từng Issue
├── qa/                   # /qa-unit-test, /qa-integration-test, /qa-e2e-test, /qa-verify
├── reviewer/             # /reviewer-pr — Review PR theo Acceptance Criteria & Code Quality
├── merge/                # /merge-steward — Kiểm tra CI xanh trước khi merge
├── writer/               # /writer-docs — Giữ README & tài liệu khớp với commit thực tế
├── release/              # /release-cut, /release-verify — Phát hành phiên bản
├── security/             # /security-cve-iso-issue — Rà soát lỗ hổng & tuân thủ
├── coordinator/          # /coordinator-status, /coordinator-sync — Đồng bộ nhiều Sprint/Repo
└── team/                 # /team-sprint-cycle — Chu trình phối hợp đa vai trò
```

---

## 2. Quy ước SDLC áp dụng cho Repo `Hoc_Hanh`

1. **Nhãn phân loại chuẩn (`_shared/labels.md`):**
   - Mỗi GitHub Issue mang **đúng 1 type label**: `epic`, `feature-request`, `bug`, `ci`, `docs`, `security`, hoặc `chore`.
   - Có thể gắn thêm nhãn luồng công việc/kích thước: `sprint`, `size:S`, `size:M`, `size:L`.
2. **Bằng chứng trước khi đánh dấu hoàn thành (`Evidence over labels`):**
   - Không đánh dấu `Done` chỉ dựa trên lời nói; mọi Issue phải gắn kèm commit SHA và kết quả chạy lệnh thực tế (`tsc`, `npm test`, `npm run build`, `npm run test:bundle`, CI run xanh).
3. **Đồng bộ GitHub Project (`Hoc_Hanh` Project #3):**
   - Mọi công việc được nhóm dưới Sprint Umbrella (`epic` + `sprint`) gồm checklist `- [x] #N`, đóng issue khi hoàn tất và đồng bộ `Status = Done` trên [GitHub Project #3](https://github.com/users/minhtung281008-code/projects/3).
4. **Cổng CI bắt buộc (`.github/workflows/ci.yml`):**
   - Mọi push/PR vào `main` tự động chạy: `npm ci` $\rightarrow$ `npx tsc --noEmit` $\rightarrow$ `npm run build` $\rightarrow$ `npm test` (78 tests gồm 53/53 lời giải chuẩn) $\rightarrow$ `npm run test:bundle` (chống rò rỉ `content/solutions/`).

---

## 3. Cách sử dụng Skills với AI Coding Agent

Khi làm việc tiếp trên repository này bằng AI Agent (Antigravity, Claude Code, Cursor, v.v.):

- **Thêm tính năng mới:** Dùng `/product-define` hoặc `/brainstorming` $\rightarrow$ `/architect-design` $\rightarrow$ `/writing-plans` $\rightarrow$ `/engineer-implement` (TDD).
- **Kiểm tra & Review:** Dùng `/qa-unit-test`, `/qa-e2e-test`, `/reviewer-pr` trước khi merge vào `main`.
- **Cập nhật tài liệu & Đồng bộ tiến độ:** Dùng `/writer-docs` và `/coordinator-sync` để đối chiếu commit thực tế với GitHub Issues và GitHub Project #3.

Xem hướng dẫn chi tiết từng vai trò tại [`.agents/skills/open-sdlc-skills/README.md`](.agents/skills/open-sdlc-skills/README.md).

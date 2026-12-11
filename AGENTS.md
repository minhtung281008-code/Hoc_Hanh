# AGENTS.md — Hướng dẫn cho AI Agents làm việc trên Repo `Hoc_Hanh`

## Quy tắc cốt lõi
1. **Kiến trúc tĩnh 100% client-side:** Next.js 15 App Router (`output: "export"`). Không thêm backend server hay hệ thống đăng nhập.
2. **Bảo mật lời giải mẫu:** Tuyệt đối không import thư mục `content/solutions/` trong bất kỳ file nào thuộc `src/`. Luôn chạy `npm run build && npm run test:bundle` để xác nhận 0 rò rỉ trong `out/`.
3. **Bản quyền & Nguồn học:** Tự biên soạn 100% nội dung tiếng Việt. Không sao chép văn bản/code từ `30-Days-Of-Python` hay `LinkedInLearning/sql-for-data-analysis-3271025`. Ghi nguồn MIT đầy đủ khi tham khảo `python-mini-projects` hoặc `microsoft/sql-server-samples`.
4. **Biên giới Video Bro Code:** Không gắn mốc vượt quá `33720s` (Python — PyQt5 GUI) hoặc `9240s` (SQL — Stored Procedures/Triggers); các module bổ sung (`py-m5`..`py-m7`, `sql-m5`..`sql-m6`) giữ `videoRefs: []`.
5. **Quy trình SDLC & Skills:** Tuân thủ bộ skill tại [`.agents/skills/open-sdlc-skills/`](.agents/skills/open-sdlc-skills/README.md) và hướng dẫn tóm tắt tại [`SKILLS.md`](SKILLS.md).

## Lệnh kiểm chứng bắt buộc trước khi commit/PR
```bash
npx tsc --noEmit
npm run build
npm test
npm run test:bundle
```

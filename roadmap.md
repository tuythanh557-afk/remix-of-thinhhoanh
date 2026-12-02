# Roadmap

- [x] Fix "Đăng nhập quản trị" button in `public/thinh-gia.html` (`target="_top"` breaks inside preview iframe) to navigate smoothly via parent `postMessage` + `target="_parent"` fallback into `/quan-tri`.
- [x] Remove serial auth/data waterfall in `/quan-tri` and auto-redirect already-signed-in users on `/auth` to `/quan-tri` so entering the admin panel is fast and never stalls.
- [x] Verify in Playwright (including iframe click from `/`, login, all 3 admin tabs, and timing) that clicking "Đăng nhập quản trị" opens the admin view cleanly with zero errors.
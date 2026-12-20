# Tabode 3.2.0 · Chrome Web Store listing draft

## English

**Tabode**

Group tabs across windows on your New Tab page. Find a page, close duplicates or stash tabs for later. Works locally.

Open a new tab to see your pages grouped by site. Click a title to switch to its window. If two tabs share an address, you can visit each one before choosing which to close or save.

- Save a link for later and close the tab in one click. Pinned tabs stay open.
- Stash a site or all your unpinned pages. Bring back a single link or a whole group.
- Use **Reopen tabs** after cleaning up or **Undo deletion** after removing a stashed page or group. Each protects the most recent action of its kind for 30 seconds on the current dashboard. Save your drafts first. Reopening a link may lose unsaved edits.
- Search open tabs, saved links and stashed groups with **Ctrl+Shift+K** or **⇧⌘K** on Mac. Bookmark and history search is optional. You can turn it off in Search.

Tabode replaces Chrome’s new tab page. Opening another new tab can take you back to the dashboard in another window. When sharing your screen, remember that viewers can see tab titles from other windows in this profile and your saved items. Tabode processes your data locally. No account or analytics.

## 简体中文

**Tabode**

在新标签页按站点整理各窗口的标签。快速搜索、关闭重复页或收纳稍后再看，数据保存在本机。

打开新标签页，就能按站点查看各个窗口的网页。点标题直接回到网页。同一网址打开了好几份时，可以逐一查看，再决定关闭或保存哪一份。

- 点击「稍后查看」会保存链接并关闭该页。已固定的标签页只保存链接。
- 可以收纳一个站点，或一次收纳所有未固定的网页。之后可以单独恢复一页，也可以恢复整组。
- 关错网页可点「重新打开」，误删收纳可点「撤销删除」。两类操作各自保留最近一次，在当前首页内有效 30 秒。重新打开网址可能无法恢复未保存的输入，请先保存草稿。
- 按 **Ctrl+Shift+K**，Mac 按 **⇧⌘K**，搜索打开的标签、稍后查看和已收纳资料。可在搜索面板按需开启或关闭书签和历史记录搜索。

Tabode 会替换 Chrome 的新标签页。再次新建标签页时，可能会切回另一个窗口中已有的首页。共享屏幕时，观看者也可能看到同一浏览器配置下其他窗口的网页标题和已保存的资料。数据在本机处理，无需账号，无使用情况追踪。

## Submission notes for the maintainer

The single purpose is organizing, finding and recovering tabs across windows from the new tab page. Only the two sections above are listing copy.

| Permission | Purpose |
| --- | --- |
| `tabs` | Read tab titles, URLs, window positions and pinned state. Find, focus, close and reopen the selected tabs. |
| `storage` | Keep saved links, stashes, shortcuts and settings locally. Remember the current dashboard in session storage. |
| `favicon` | Display site icons from Chrome’s local cache. |
| `history` and `bookmarks` (optional) | Read matching results locally when the user opts in to extended search. No write operations. |

No host permissions or remotely hosted code. The new tab override and the keyboard shortcut both lead to the same dashboard.

- Check that the store item matches `gbbakbpcbbcilmggnkcahkemicknngbo`. The local build keeps the earlier manifest key. Verify the actual store assignment before distributing an update.
- Publish the [privacy policy](PRIVACY.md) and check the public URL while signed out before submitting. The intended URL is [the policy on main](https://github.com/tinggengyan/tab-out/blob/main/docs/PRIVACY.md).
- Use `extension/icons/icon128.png` and the English and Simplified Chinese screenshots in the local delivery folder `dist/tabode-3.2.0-listing/`. Each locale includes `01-overview.png`, `02-choose.png` and `03-dark.png` at 1280 × 800. Screenshots use fictional pages and saved links.
- Upload only the tested `tabode-3.2.0-store.zip` after sign-off. Compare its SHA-256 with the annotated Git tag `v3.2.0`. Keep screenshots, source archives and verification files outside the extension ZIP.
- Check the actual permission prompt, denial and revocation in Chrome, complete independent acceptance and run the [trial](ai-tasks/2026-12-20-launch-quality/requirements.md) before public submission.

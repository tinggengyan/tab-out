# Tabode 3.2.2 · Chrome Web Store listing draft

## English

**Tabode**

Group tabs across windows on your New Tab page. Find a page, close duplicates or stash tabs for later. Works locally.

Open a new tab to see your pages grouped by site. Click a title to switch to its window. If two tabs share an address, you can visit each one before choosing which to close or save.

- Save a link for later and close the tab in one click. Pinned tabs stay open.
- Stash a site or all your unpinned pages. Bring back a single link or a whole group.
- Use **Reopen tabs** after cleaning up or **Undo deletion** after removing a stashed page or group. Each protects the most recent action of its kind for 30 seconds on the current dashboard. Save your drafts first. Reopening a link may lose unsaved edits.
- Search open tabs, saved links and stashed groups with **Ctrl+Shift+K** or **⇧⌘K** on Mac by default. Change the shortcut in **Settings → Search shortcut → Edit**.
- Bookmark and history search is optional. Tabode only reads these records on your device. Closing Search clears temporary results. To revoke both permissions, clear the search box and choose **Turn off**.

Tabode replaces Chrome’s new tab page. Opening another new tab can take you back to the dashboard in another window. When sharing your screen, remember that viewers can see tab titles from other windows in this profile and your saved items. Tabode processes your data locally. No account or analytics.

## 简体中文

**Tabode**

在新标签页按站点整理各窗口的标签。快速搜索、关闭重复页或收纳稍后再看，数据保存在本机。

打开新标签页，就能按站点查看各个窗口的网页。点标题直接回到网页。同一网址打开了好几份时，可以逐一查看，再决定关闭或保存哪一份。

- 点击「稍后查看」会保存链接并关闭该页。已固定的标签页只保存链接。
- 可以收纳一个站点，或一次收纳所有未固定的网页。之后可以单独恢复一页，也可以恢复整组。
- 关错网页可点「重新打开」，误删收纳可点「撤销删除」。两类操作各自保留最近一次，在当前首页内有效 30 秒。重新打开网址可能无法恢复未保存的输入，请先保存草稿。
- 默认按 **Ctrl+Shift+K**，Mac 按 **⇧⌘K**，搜索打开的标签、稍后查看和已收纳资料。通过「设置 → 搜索快捷键 → 修改」自定义按键。
- 可按需开启书签和历史记录搜索。Tabode 只在本机读取这些记录。退出搜索会清除临时结果。如要撤销这两项授权，请清空搜索框，再点「关闭」。

Tabode 会替换 Chrome 的新标签页。再次新建标签页时，可能会切回另一个窗口中已有的首页。共享屏幕时，观看者也可能看到同一浏览器配置下其他窗口的网页标题和已保存的资料。数据在本机处理，无需账号，无使用情况追踪。

## Privacy practices for the developer dashboard

Only the two sections above are listing copy. The following fields are prepared for the [Privacy practices tab](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy). Confirm the live form against the candidate package before certifying.

### Single purpose

Tabode helps users organize, find and recover browser tabs across windows from Chrome’s new tab page.

| Permission | Purpose |
| --- | --- |
| `tabs` | Read titles, URLs, tab and window IDs, positions and pinned state. Group and count open tabs, find duplicates, switch, close and reopen tabs. |
| `storage` | Keep saved links, stashes, shortcuts and preferences locally. Remember the current dashboard in session storage. |
| `favicon` | Display site icons from Chrome’s local cache. |
| `bookmarks` (optional) | Read the bookmark tree to match titles and addresses and show their folders when the user enables extended search. Tabode never edits bookmarks. |
| `history` (optional) | Search recent and older visits locally by title and URL when the user enables extended search. Tabode never edits browsing history. |

### Remote code and site access

No remote code or host permissions. Scripts, styles and fonts are bundled. The new tab override and keyboard shortcut both lead to the same dashboard.

### Data usage

Disclose **Web history** (visited URLs, titles and visit times) and the local handling of tab and bookmark metadata. Opening Search with optional access loads the bookmark tree and up to 3,000 recent history entries. A typed query can retrieve up to 200 further history matches. Queries and results are temporary. Saved links, including archived and dismissed items, shortcuts and stashed groups persist locally and are included in user-initiated exports. Tabode does not read page bodies or form fields or track clicks, keystrokes or browsing activity for analytics.

### Limited Use

Tabode uses data only for the tab management features described above. It does not sell or transfer user data to third parties, use it for unrelated purposes or use it to determine creditworthiness or eligibility for lending. Opening a link navigates directly to the destination website.

### Privacy policy URL

[Tabode Privacy Policy](https://github.com/tinggengyan/tab-out/blob/main/docs/PRIVACY.md)

## Submission checks

- Check that the store item matches `gbbakbpcbbcilmggnkcahkemicknngbo`. The local build keeps the earlier manifest key. Verify the actual store assignment before distributing an update.
- Check the public URL while signed out. Confirm the policy matches [the local text](PRIVACY.md) and the dashboard disclosures.
- Use `extension/icons/icon128.png` and the English and Simplified Chinese screenshots in the local delivery folder `dist/tabode-3.2.2-listing/`. Each locale includes `01-overview.png`, `02-choose.png` and `03-dark.png` at 1280 × 800. Screenshots use fictional pages and saved links.
- Upload only the tested `tabode-3.2.2-store.zip` after sign-off. Check its SHA-256 against `tabode-3.2.2-store.zip.sha256` from the same delivery. Keep screenshots, source archives and verification files outside the extension ZIP.
- Check the actual permission prompt, denial and revocation in Chrome, complete independent acceptance and run the [trial](ai-tasks/2026-12-20-launch-quality/requirements.md) before public submission.

## GitHub distribution

GitHub hosts the source, version history and development instructions. Keep the repository URL and old releases intact. A new GitHub release should identify its source tag and link to the changelog, privacy policy and migration instructions. Leave the extension ZIP out of release assets. GitHub provides the source archives.

After the owner approves publication and the official listing is visible to signed-out visitors, verify the publisher, extension ID, name, version and installation path. Test the move from the previous unpacked version with a disposable profile and a backup, including an import if the new installation uses separate storage. Do not promise automatic migration until it has been observed.

Then replace the pre-launch notice in the README with a single **Add to Chrome** link near the top, set the repository website to the verified listing and keep developer installation below the user guide. Check that all public install links point to that same item. Keep the existing local backup instructions available during the transition.

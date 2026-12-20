# Tabode

**Keep tabs on your tabs.**

Tabode (formerly Tab Out) turns Chrome’s new tab page into a live dashboard for open pages across your windows. Find an open page, close duplicates, or set tabs aside to reopen later. The interface is available in English and Simplified Chinese.

[Download the latest release](https://github.com/tinggengyan/tab-out/releases/latest) · [Changelog](CHANGELOG.md) · [Privacy policy](docs/PRIVACY.md)

## Install and update

1. Download the extension ZIP from the [latest GitHub release](https://github.com/tinggengyan/tab-out/releases/latest) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the extracted folder that contains `manifest.json`.
4. Open a new tab.

If you install from source, clone [this repository](https://github.com/tinggengyan/tab-out) and select its `extension/` folder in step 3.

To upgrade from Tab Out or an earlier Tabode release, export a backup, keep your existing installation and replace the files in its folder with the contents of the new ZIP. For a Git checkout, run `git pull`. Then open `chrome://extensions`, click **Reload** on the existing extension and refresh the dashboard. The name changes to Tabode and your saved data stays in place.

### Upgrading from 2.x

Update and reload your existing installation to keep its local data. On first launch, 3.0 copies your 2.x projects into **Stashed** groups and leaves the original data in place. To run the [archived 2.x workbench](https://github.com/tinggengyan/tab-out/tree/v2.3-workbench-archive), use a separate Chrome profile.

## Manage tabs

- **One dashboard per Chrome profile.** Pressing `⌘T` on Mac, `Ctrl+T` on Windows or Linux, or clicking **+** returns to the existing Tabode page, even in another window. Once you close it, the next new tab opens a fresh dashboard.
- **Background windows stay in the background.** If another app or an automation opens a New Tab in a background window, Tabode leaves it alone. If you bring that window forward while the dashboard is still selected, Tabode resumes normal reuse. If the task has moved on to a website, that page stays open.
- **See open pages by site.** Cards update as tabs change, including in other windows. Click a page to switch to an open copy. The **Homepages** card gathers landing pages such as Gmail, X, LinkedIn, GitHub and YouTube. Localhost tab labels show their port numbers.
- **Close the right tab.** For a single unpinned tab, **×** closes it. A badge like `(2x)` means the same URL is open more than once. Choose a copy by window and position or explicitly close all unpinned copies. **Go to tab** lets you check a draft first. When you return, look for **Last viewed**. Press **Esc** to cancel.
- **Save for later.** The bookmark button saves one link to the checklist and closes that tab in one click. A pinned tab stays open. When several tabs share the URL, choose which to save and close. If saving fails, the tab stays open. Check off a saved link to move it to the searchable archive.
- **Clean up a site or all windows.** Site and dashboard buttons close, deduplicate or stash multiple tabs directly. Pinned tabs stay open. **Close all** asks for confirmation the first time. Expand a long list with **Enter** or **Space** to continue at the first newly shown title.
- **Keep your place as you clean up.** When you close a site, only the cards below it move up. Columns can finish at different heights until you reload the dashboard or resize it enough to change the column count. Tabode respects your system’s reduced motion setting.
- **Stash and restore.** Reopen a page or a whole group from **Stashed**. Restoring a group skips pages already open. Removing a page or deleting a group leaves the rest of the list in place.

**Two independent 30-second actions** are available on the current dashboard. **Reopen tabs** reverses the latest close, deduplication, stash or save-and-close. **Undo deletion** puts the latest removed stash entry or group back in the list without opening pages. A new action of the same kind replaces the earlier one. Reloading or closing the dashboard clears both.

Save any drafts before cleaning up. Reopening a URL may not recover unsaved edits.

## Search

Click **Search** or press `/` when the dashboard has focus. To open search from elsewhere in Chrome, press `⇧⌘K` on Mac or `Ctrl+Shift+K` on Windows or Linux. The browser shortcut opens search on the existing dashboard when one is open. You can change the shortcut in `chrome://extensions/shortcuts`.

Search includes open tabs, **Saved for later** and **Stashed**. Use the arrow keys and **Enter** to switch to a tab, open a page or reveal a stashed group.

To include bookmarks and browsing history, click **Turn on** in the search panel and approve Chrome’s read access. To revoke both permissions, clear the search field and click **Turn off** in the same panel.

## Settings

Tabode follows your system appearance by default. Click the **Settings** gear next to **Search** and choose **System**, **Light** or **Dark** under **Appearance**. Tabode remembers your choice on this device.

**About Tabode** explains cross-window visibility and optional permissions. It also shows the installed version, developer, original author and license. Click the original author's name to open the original project on GitHub.

## Shortcuts and backups

In a wide window, use **+** in the left sidebar to add a site shortcut. Drag shortcuts up or down to reorder them, or right-click one to **Move up**, **Move down**, edit or delete it. With a shortcut focused, press **Alt** (**Option** on Mac) + **↑** or **↓** to move it. Tabode saves the order locally and includes it in backups.

**Export** downloads a `tabode.config` backup of your shortcuts, saved-for-later list and stashed groups. **Import** replaces any shortcut and saved-for-later lists included in the file and merges its stashed groups with yours. You can import existing `tab-out.config` files, including backups from the original extension and v2.3, without renaming them.

For an unpacked installation, edit [`extension/config.js`](extension/config.js) to add **Homepages** patterns or define custom site groups. See the [grouping implementation](extension/lib/grouping.js) for the supported rule fields.

## Development

Chrome loads the HTML, CSS and JavaScript directly from `extension/`. Use Node.js 22 or later for repository checks. `nvm use` selects Node 24.

```bash
nvm use
npm test            # Unit and integration tests
npm run check       # JavaScript syntax checks
npm run e2e:home    # Chrome end-to-end tests for the dashboard, search and recovery
npm run package     # Extension ZIP in dist/
```

`npm run e2e:home` looks for Chrome for Testing in the Puppeteer cache and runs with disposable profiles. Set `CHROME_FOR_TESTING=<binary>` to specify a browser binary and `TAB_OUT_TEST_ARTIFACTS=<dir>` to keep screenshots. Set `TABODE_EXTENSION_DIR=<extracted-folder>` to test an unpacked ZIP. The granted-search suite uses a temporary copy with optional permissions pre-granted. See [the verification guide](CLAUDE.md#commands) for what the suites cover.

## Privacy

**Screen sharing** can expose tab titles from other windows in the same Chrome profile, saved links and stashed groups when your dashboard is visible. Tabode processes tab and search data on your device. Saved lists and shortcuts stay in Chrome’s local extension storage. The dashboard uses Chrome’s local site icon cache and bundled fonts. See the [privacy policy](docs/PRIVACY.md) for details.

## License

[MIT](LICENSE)

Built by [Zara](https://x.com/zarazhangrui), rebuilt by TinggengYan

[Original Tab Out project on GitHub](https://github.com/zarazhangrui/tab-out)

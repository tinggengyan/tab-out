<p align="center">
  <img src="extension/icons/icon128.png" width="76" height="76" alt="">
</p>

<h1 align="center">Tabode</h1>

<p align="center"><strong>Find the right tab, even when it’s in another window.</strong></p>

<p align="center">Open source · Local only · No tracking</p>

Tabode turns Chrome’s new tab page into a dashboard of open tabs grouped by site. Search across windows, pick which duplicate to close, or stash a group for tomorrow. Available in English and Simplified Chinese.

**Tabode 3.2.2** · [What’s new](CHANGELOG.md) · [Privacy](docs/PRIVACY.md) · [Upgrading from Tab Out](#upgrading-from-tab-out)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/dashboard-dark.png">
  <img src="docs/screenshots/dashboard.png" alt="Tabode groups 19 tabs by site, flags a duplicate and keeps saved links and stashed groups on the right.">
</picture>

Tabode is available [from source](#developer-installation). The Chrome Web Store version is not yet available.

## Manage tabs

- **Reuse your dashboard.** Pressing `⌘T` on Mac, `Ctrl+T` on Windows or Linux, or clicking **+** returns to the existing Tabode page, even in another window. Once you close it, the next new tab opens a fresh dashboard.
- **Background windows stay in the background.** If another app or an automation opens a New Tab in a background window, Tabode leaves it alone. If you bring that window forward while the dashboard is still selected, Tabode resumes normal reuse. If the task has moved on to a website, that page stays open.
- **See open pages by site.** Cards update as tabs change, including in other windows. Click a page to switch to an open copy. The **Homepages** card gathers landing pages such as Gmail, X, LinkedIn, GitHub and YouTube. Localhost tab labels show their port numbers.
- **Close the right tab.** For a single unpinned tab, **×** closes it. A badge like `(2x)` means the same URL is open more than once. Choose a copy by window and position or explicitly close all unpinned copies. **Go to tab** lets you check a draft first. When you return, look for **Last viewed**. Press **Esc** to cancel.
- **Save for later.** The bookmark button saves one link to the checklist and closes that tab in one click. A pinned tab stays open. When several tabs share the URL, choose which to save and close. If saving fails, the tab stays open. Check off a saved link to move it to the searchable archive.
- **Clean up a site or all windows.** Site and dashboard buttons close, deduplicate or stash multiple tabs directly. Pinned tabs stay open. **Close all** asks for confirmation the first time. Expand a long list with **Enter** or **Space** to continue at the first newly shown title.
- **Keep your place.** When you close a site, only the cards below it move up. Tabode respects your system’s reduced motion setting.
- **Stash and restore.** Reopen a page or a whole group from **Stashed**. Restoring a group skips pages already open. Removing a page or deleting a group leaves the rest of the list in place.

**Two independent 30-second actions** are available on the current dashboard. **Reopen tabs** reverses the latest close, deduplication, stash or save-and-close. **Undo deletion** puts the latest removed stash entry or group back in the list without opening pages. A new action of the same kind replaces the earlier one. Reloading or closing the dashboard clears both.

Save any drafts before cleaning up. Reopening a URL may not recover unsaved edits.

## Search

Click **Search** or use the shortcut shown next to it. The default is **⇧⌘K** on Mac or **Ctrl+Shift+K** on Windows and Linux. You can use it anywhere in Chrome. The slash key is regular text.

If you already have a dashboard open, the shortcut brings it forward and focuses Search in place. Press it again to keep your query and return to the input. On a fresh New Tab where the address bar still has the keyboard, the first command can switch the same tab to the search view once.

To change or clear the binding, open **Settings → Search shortcut → Edit**. In Chrome’s shortcuts page, find **Tabode → Open Tabode search** and choose a key combination. The dashboard reads the new binding when you return. With no shortcut assigned, you can still click **Search**.

Search includes open tabs, **Saved for later** and **Stashed**. Use the arrow keys and **Enter** to switch to a tab, open a page or reveal a stashed group.

To include bookmarks and browsing history, click **Turn on**. Chrome asks for permission to read and change both. Tabode only reads them on your device. You can decline and keep using the default search.

Closing Search clears your query, results and temporary search data. To revoke access as well, clear the search field and click **Turn off**. Your bookmarks and history stay in Chrome.

## Settings

Tabode follows your system appearance by default. Click the **Settings** gear next to **Search** and choose **System**, **Light** or **Dark** under **Appearance**. Tabode remembers your choice on this device.

**About Tabode** explains cross-window visibility and optional permissions. It also shows the installed version, developer, original author and license. Click the original author's name to open the original project on GitHub.

## Shortcuts and backups

In a wide window, use **+** in the left sidebar to add a site shortcut. Drag shortcuts up or down to reorder them, or right-click one to **Move up**, **Move down**, edit or delete it. With a shortcut focused, press **Alt** (**Option** on Mac) + **↑** or **↓** to move it. Tabode saves the order locally and includes it in backups.

**Export** downloads a readable `tabode.config` backup of your shortcuts, saved links and stashed groups. Dismissing a saved link hides it from the list. Archived and dismissed links remain in the backup, so keep the file private.

**Import** replaces any shortcut and saved-for-later lists included in the file and merges its stashed groups with yours. You can import existing `tab-out.config` files, including backups from the original extension and v2.3, without renaming them.

## Privacy

**Screen sharing** can expose tab titles from other windows in the same Chrome profile, saved links and stashed groups when your dashboard is visible. Tabode processes tab and search data on your device. Saved lists and shortcuts stay in Chrome’s local extension storage. The dashboard uses Chrome’s local site icon cache and bundled fonts. See the [privacy policy](docs/PRIVACY.md) for details.

## Upgrading from Tab Out

Tab Out is now **Tabode**. The repository name stays `tab-out` so existing clones and links keep working.

1. **Back up first.** Use **Export** in the current dashboard. Keep the downloaded `tab-out.config` or `tabode.config` file somewhere private. Save unfinished work separately.
2. **Update in place.** For an unpacked installation, keep the same Chrome profile and folder. Update your Git checkout or replace the extension files in that folder with the contents of [`extension/`](extension/). In `chrome://extensions`, click **Reload** on the existing extension and refresh the dashboard.
3. **Check your data.** Verify the sidebar order, saved and archived links, and stashed groups. If they are present, no import is needed.

**Moving to a different installation or profile?** Keep the original until you have checked the new one. A different extension ID or Chrome profile can have separate storage. Export any data already in the destination before importing. **Import** replaces included shortcuts and saved lists and merges stashed groups. Check your theme and keyboard shortcut separately.

On first launch, version 3 copies projects from 2.x into **Stashed** groups and leaves the originals in place. Use a separate Chrome profile to run the [archived 2.x workbench](https://github.com/tinggengyan/tab-out/tree/v2.3-workbench-archive).

## Developer installation

Chrome can load the source directly. No build step or Node.js installation is needed to run Tabode.

1. Clone the repository with `git clone https://github.com/tinggengyan/tab-out.git`.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the [`extension/`](extension/) directory inside `tab-out`. It contains `manifest.json`.
4. Open a new tab. To update a clean checkout on `main`, run `git pull --ff-only` in the repository and reload the extension.

GitHub releases document source versions. GitHub’s automatic source archives contain the entire repository. The extension lives in the `extension/` subdirectory.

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

## License

[MIT](LICENSE)

Built by [Zara](https://x.com/zarazhangrui), rebuilt by TinggengYan

[Original Tab Out project on GitHub](https://github.com/zarazhangrui/tab-out)

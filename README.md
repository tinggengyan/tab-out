# Tab Out

**Keep tabs on your tabs.**

Tab Out turns Chrome’s new tab page into a live dashboard for open pages across your windows. Find an open page, close duplicates, or set tabs aside to reopen later. The interface is available in English and Simplified Chinese.

[Download the latest release](https://github.com/tinggengyan/tab-out/releases/latest) · [Changelog](CHANGELOG.md) · [Privacy policy](docs/PRIVACY.md)

## Install and update

1. Download the extension ZIP from the [latest GitHub release](https://github.com/tinggengyan/tab-out/releases/latest) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the extracted folder that contains `manifest.json`.
4. Open a new tab.

If you install from source, clone [this repository](https://github.com/tinggengyan/tab-out) and select its `extension/` folder in step 3.

To update an existing installation, download the new ZIP and replace the files in your existing extension folder. For a Git checkout, run `git pull`. Then click **Reload** on Tab Out in `chrome://extensions` and refresh the dashboard.

### Upgrading from 2.x

Update and reload your existing installation to keep its local data. On first launch, 3.0 copies your 2.x projects into **Stashed** groups and leaves the original data in place. To run the [archived 2.x workbench](https://github.com/tinggengyan/tab-out/tree/v2.3-workbench-archive), use a separate Chrome profile.

## Manage tabs

- **One dashboard per Chrome profile.** Pressing `⌘T` on Mac, `Ctrl+T` on Windows or Linux, or clicking **+** returns to the existing Tab Out page, even in another window. Once you close it, the next new tab opens a fresh dashboard. The attribution stays at the bottom as you scroll.
- **See open pages by site.** Cards update as tabs change, including in other windows. Click a page to switch to an open copy. The **Homepages** card gathers landing pages such as Gmail, X, LinkedIn, GitHub and YouTube. Localhost tab labels show their port numbers.
- **Close, deduplicate or stash.** Use a site card or the actions above the grid to work across windows. A badge such as `(2x)` marks repeated URLs. The **×** beside a page closes its unpinned copies across windows. Tab cleanup skips pinned tabs. **Close all** asks for confirmation the first time, and **Undo** can reverse the latest close or stash operation for 30 seconds.
- **Reopen pages later.** **Save for later** adds a page to a checklist and closes its unpinned copies. Checking off an entry moves it into the searchable archive. **Stashed** lets you reopen individual pages or a whole batch. Restoring a batch skips pages that are already open.

## Search

Click **Search** or press `/` when the dashboard has focus. To open search from elsewhere in Chrome, press `⇧⌘K` on Mac or `Ctrl+Shift+K` on Windows or Linux. The browser shortcut opens search on the existing dashboard when one is open. You can change the shortcut in `chrome://extensions/shortcuts`.

Search includes open tabs, **Saved for later** and **Stashed**. Use the arrow keys and **Enter** to switch to a tab, open a page or reveal a stashed group.

To include bookmarks and browsing history, click **Turn on** in the search panel and approve Chrome’s read access. To revoke both permissions, clear the search field and click **Turn off** in the same panel.

## Shortcuts and backups

In a wide window, use **+** in the left sidebar to add a site shortcut. Right-click a shortcut to edit or delete it.

**Export** downloads a `tab-out.config` backup of your shortcuts, saved-for-later list and stashed groups. **Import** replaces any shortcut and saved-for-later lists included in the file and merges its stashed groups with yours. Import also accepts backups from the original extension and v2.3.

For an unpacked installation, edit [`extension/config.js`](extension/config.js) to add **Homepages** patterns or define custom site groups. See the [grouping implementation](extension/lib/grouping.js) for the supported rule fields.

## Development

Chrome loads the HTML, CSS and JavaScript directly from `extension/`. Use Node.js 22 or later for repository checks. `nvm use` selects Node 24.

```bash
nvm use
npm test            # Unit and integration tests
npm run check       # JavaScript syntax checks
npm run e2e:home    # Chrome end-to-end tests for the dashboard and search
npm run package     # Extension ZIP in dist/
```

`npm run e2e:home` looks for Chrome for Testing in the Puppeteer cache and runs with disposable profiles. Set `CHROME_FOR_TESTING=<binary>` to specify a browser binary and `TAB_OUT_TEST_ARTIFACTS=<dir>` to keep screenshots. See [the verification guide](CLAUDE.md#commands) for what the suites cover.

## Privacy

Tab Out processes tab and search data on your device. Saved lists and shortcuts stay in Chrome’s local extension storage. The dashboard uses Chrome’s local site icon cache and bundled fonts. See the [privacy policy](docs/PRIVACY.md) for details.

## License

[MIT](LICENSE)

Built by [Zara](https://x.com/zarazhangrui), rebuilt by TinggengYan

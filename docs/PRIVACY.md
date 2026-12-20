# Tabode Privacy Policy

Last updated December 20, 2026 · Tabode 3.2.2 (formerly Tab Out)

Tabode replaces Chrome’s new tab page to help you organize and find tabs across windows. It processes your data on your device. Tabode does not upload, sell or share your browsing data with the developer, advertisers or other third parties. It has no account system, analytics, telemetry or AI service.

## Open tabs and screen sharing

Tabode reads tab titles and addresses across windows in the same Chrome profile to group, count and search tabs, detect duplicates, and let you switch, save, close or reopen them. It uses tab and window IDs, tab positions and pinned status to distinguish copies. It does not read webpage contents or save form drafts.

Someone viewing your dashboard can see titles from other windows, saved links and site names, even if you share just one window. Opening a new tab can bring an existing dashboard to the front. Search results may also show bookmarks and browsing history if you enable them.

## Search and optional permissions

By default, Search looks through open tabs, saved links and stashed groups. Choosing **Turn on** requests both bookmark and history permissions. Chrome’s prompt allows reading and changing these records. Tabode uses the APIs only to read them. Declining leaves the default search available.

When enabled, opening Search loads the bookmark tree and up to 3,000 recent history entries into memory. Typing a query can retrieve up to 200 additional matches from Chrome’s history on this device. This can include data Chrome has synced from other devices. Tabode does not save your search terms or results to persistent storage.

Starting with 3.2.2, closing Search clears the query, results and temporary search data from the panel and discards late responses. The permissions remain active for your next search. To revoke both, clear the search box and choose **Turn off**. This also clears the bookmark and history results. Your original bookmarks and history stay in Chrome.

## Storage and your choices

- **On this device.** Tabode keeps shortcuts, saved and archived links, stashed groups, timestamps and a few preferences in Chrome’s local extension storage. Appearance is stored locally. Chrome manages the search shortcut and Tabode reads the current assignment to display it. The dashboard tab ID is stored for the browser session.
- **Removing links.** Checking off a saved link archives it. Dismissing it hides it from your lists but keeps the record locally and in exports. You can remove shortcuts and delete stashed links and groups from the dashboard.
- **Recovery.** The dashboard temporarily keeps information about the most recent tab closure and stash deletion. Each undo action is available for 30 seconds, until another action of that type replaces it, or until the dashboard closes or reloads, whichever comes first. Reopening a link may not recover unsaved work.
- **Backups.** Export downloads a readable file named `tabode.config` containing shortcuts, saved links (including archived and dismissed items) and stashed groups. Keep it private. Import reads the file you select locally. Uninstalling removes the extension’s local storage. Files you exported remain until you delete them separately.
- **Older versions.** Data from Tab Out 2.x such as projects, snapshots or browsing memory may still be present locally. Version 3 copies old projects into stashed groups once and leaves the original data in place.

## Chrome permissions and network use

The required permissions are `tabs` for managing tabs, `storage` for local lists and session state, and `favicon` for site icons from Chrome’s cache. The optional permissions are `bookmarks` and `history` for extended search. Tabode requests no website host permissions. Fonts are bundled. Following or reopening a link loads the destination website in your browser as usual.

Tabode’s use of information received from Chrome APIs complies with the Chrome Web Store User Data Policy, including its [Limited Use requirements](https://developer.chrome.com/docs/webstore/program-policies/limited-use).

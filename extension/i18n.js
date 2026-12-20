/* ================================================================
   Tabode — Internationalization (i18n)

   Simple locale system: auto-detects browser language, provides
   a t(key, params) function for all user-facing strings.
   Supports English (default) and Simplified Chinese.
   ================================================================ */

'use strict';

const I18N_LOCALES = {
  en: {
    // Greetings
    'greeting.morning':       'Good morning',
    'greeting.afternoon':     'Good afternoon',
    'greeting.evening':       'Good evening',

    // Time ago
    'time.justNow':           'just now',
    'time.minAgo':            '{n} min ago',
    'time.hrAgo':             '{n} hr ago',
    'time.hrsAgo':            '{n} hrs ago',
    'time.yesterday':         'yesterday',
    'time.daysAgo':           '{n} days ago',

    // Section headers
    'section.rightNow':       'Right now',
    'section.openTabs':       'Open tabs',
    'section.savedForLater':  'Saved for later',

    // Labels & badges
    'label.homepages':        'Homepages',
    'label.tabOpen':          '{n} tab open',
    'label.tabsOpen':         '{n} tabs open',
    'label.duplicate':        '{n} duplicate',
    'label.duplicates':       '{n} duplicates',
    'label.domain':           '{n} site',
    'label.domains':          '{n} sites',
    'label.item':             '{n} item',
    'label.items':            '{n} items',
    'label.openTabs':         'Open tabs',

    // Buttons
    'btn.closeAll':           'Close {n} tab',
    'btn.closeAllPlural':     'Close all {n} tabs',
    'btn.closeDupe':          'Close {n} duplicate',
    'btn.closeDupePlural':    'Close {n} duplicates',
    'btn.closeExtras':        'Close extras',
    'btn.saveForLater':       'Save for later',
    'btn.closeThisTab':       'Close this tab',
    'btn.dismiss':            'Dismiss',
    'btn.archive':            'Archive',

    // Empty states
    'empty.inboxZero':        'Inbox zero, but for tabs.',
    'empty.youAreFree':       "You're free.",
    'empty.nothingSaved':     'Nothing saved. Living in the moment.',
    'empty.noResults':        'No results',
    'empty.zeroDomains':      '0 domains',

    // Toast messages
    'toast.closedExtras':     'Closed extra Tabode tabs',
    'toast.tabClosed':        'Tab closed',
    'toast.savedForLater':    'Saved for later',
    'toast.failedToSave':     'Failed to save tab',
    'toast.closedFrom':       'Closed {n} tab from {label}',
    'toast.closedFromPlural': 'Closed {n} tabs from {label}',
    'toast.closedDupes':      'Closed duplicates, kept one copy each',
    'toast.allClosed':        'All tabs closed. Fresh start.',

    // Dupe banner
    'banner.dupeText':        'You have <strong>{n}</strong> Tabode tabs open. Keep just this one?',

    // Overflow
    'overflow.more':          '+{n} more',

    // Search
    'search.archivePlaceholder': 'Search archived tabs...',

    // Smart titles
    'title.postBy':           'Post by @{user}',
    'title.issue':            '{repo} Issue #{n}',
    'title.pr':               '{repo} PR #{n}',
    'title.youtubeVideo':     'YouTube Video',
    'title.redditPost':       'r/{sub} post',
    'title.substack':         "{name}'s Substack",
    'title.githubPages':      '{name} (GitHub Pages)',

    // Shortcuts
    'shortcuts.add':          'Add shortcut',
    'shortcuts.up':           'Move up',
    'shortcuts.down':         'Move down',
    'shortcuts.orderFailed':  'Could not save shortcut order',
    'shortcuts.edit':         'Edit',
    'shortcuts.delete':       'Delete',
    'shortcuts.name':         'Name',
    'shortcuts.url':          'URL',
    'shortcuts.save':         'Save',
    'shortcuts.cancel':       'Cancel',
    'shortcuts.export':       'Export to {filename}',
    'shortcuts.import':       'Import a backup',
    'toast.exported':         'Exported — saved to Downloads/{filename}',
    'toast.imported':         'Imported {n} item',
    'toast.importedPlural':   'Imported {n} items',
    'toast.importFailed':     'Import failed: invalid file',
    'confirm.import':         'Replace current shortcuts and saved tabs with imported data? Stashed groups are added, not replaced.',

    // Tab Groups (OneTab)
    'collected.title':        'Stashed',
    'tabGroups.collectAll':   'Stash all',
    'tabGroups.restoreAll':   'Restore all',
    'tabGroups.delete':       'Delete',
    'tabGroups.tabCount':     '{n} tabs',
    'tabGroups.empty':        'No saved groups.',
    'toast.collected':        'Stashed {n} tabs',
    'toast.restored':         'Restored {n} tabs',
    'toast.groupDeleted':     'Group deleted',
    'btn.undo':               'Undo',
    'toast.restorePartial':   'Restored {n} tabs; {failed} could not be opened and stay stashed',
    'toast.undonePartial':    'Reopened {n} tabs; {failed} could not be opened',
    'toast.openFailed':       'This page could not be opened',
    'btn.closeAllShort':      'Close {n}',
    'btn.closeEverything':    'Close all',
    'btn.collect':            'Stash',
    'btn.dedupShort':         'Dedupe {n}',
    'label.tab':              '{n} tab',
    'label.tabs':             '{n} tabs',
    'btn.dedupAll':           'Close {n} duplicates',
    'toast.undone':           'Reopened {n} tabs',
    'toast.undoExpired':      'Nothing to undo',
    'confirm.closeAll':       'Close {n} unpinned tabs across windows? You can reopen the links for 30 seconds. Unsaved work may be lost.',

    // Search
    'search.trigger':         'Search',
    'search.shortcut':        'Search shortcut',
    'search.unassigned':      'Not set',
    'search.editShortcut':    'Edit',
    'search.editHint':        'Change the Tabode shortcut in Chrome',
    'search.placeholder':     'Search open tabs, saved for later and stash',
    'search.placeholderAll':  'Search tabs, saved for later, stash, bookmarks and history',
    'search.hint':            'Type a word from a page title or web address.',
    'search.group.tabs':      'Open tabs',
    'search.group.saved':     'Saved for later',
    'search.group.stash':     'Stashed',
    'search.group.bookmarks': 'Bookmarks',
    'search.group.history':   'History',
    'search.more':            '{n} more',
    'search.thisWindow':      'This window',
    'search.otherWindow':     'Other window',
    'search.inRecord':        'In “{name}”',
    'search.today':           'Today {time}',
    'search.yesterday':       'Yesterday {time}',
    'search.actSwitch':       'Switch to tab',
    'search.actOpen':         'Open',
    'search.actShow':         'Show in stash',
    'search.grantTitle':      'Also search bookmarks and history',
    'search.grantText':       'Chrome asks for read and change access. Tabode only reads this data locally and never uploads it.',
    'search.grantBtn':        'Turn on',
    'search.grantFailed':     'Chrome did not open the permission prompt ({reason}). If Tabode was just updated, reload it in chrome://extensions and try again.',
    'search.grantedTitle':    'Bookmarks and history are on',
    'search.grantedText':     'Turning them off gives both permissions back to Chrome. You can turn them on again any time.',
    'search.revokeBtn':       'Turn off',
    'search.revokeFailed':    'Chrome did not turn them off ({reason}).',
    'search.none':            'Nothing found for “{q}”',
    'search.noneHint':        'Searched {scope}. Try a shorter word or a site name.',
    'search.scopeBase':       'open tabs, saved for later and stash',
    'search.scopeAll':        'open tabs, saved for later, stash, bookmarks and history',
    'search.scopeLabel':      'Searching {scope}',
    'search.keySelect':       'select',
    'search.keyOpen':         'open',
    'search.keyClose':        'close',
    'theme.settings':         'Settings',
    'theme.label':            'Appearance',
    'theme.system':           'System',
    'theme.light':            'Light',
    'theme.dark':             'Dark',
    'theme.done':             'Done',
    'empty.start': "Open a few websites, then come back to see your tabs grouped by site.",
    'about.privacy': "This page shows tabs across windows in this profile and your saved links. Others can see them when you share this window. Data stays on this device. Bookmark and history search is optional.",
    'copy.close': "Choose a tab to close",
    'copy.save': "Choose a tab to save for later",
    'copy.here': "This window",
    'copy.other': "Window {n}",
    'copy.position': "Tab {n}",
    'copy.view': "Go to tab",
    'copy.checked': "Last viewed",
    'copy.pinned': "Pinned",
    'copy.closeOne': "Close this tab",
    'copy.saveOne': "Save & close",
    'copy.saveOnly': "Save link only",
    'copy.closeAll': "Close {n} unpinned tabs",
    'copy.saveAll': "Save one link & close {n} tabs",
    'copy.warning': "Undo reopens links. Unsaved edits may be lost.",
    'copy.changed': "Tabs changed. Check the list again.",
    'copy.none': "This page is no longer open.",
    'copy.cancel': "Cancel",
    'copy.error': "Could not finish. Check your open tabs.",
    'stash.remove': "Remove from stash",
    'stash.deleted': "Removed 1 saved link",
    'stash.deletedGroup': "Deleted a group with 1 page",
    'stash.deletedGroups': "Deleted a group with {n} pages",
    'stash.undo': "Undo deletion",
    'stash.back': "Restored to stash",
    'stash.error': "Could not update the stash. Try again.",
    'stash.conflict': "This group changed. Your latest changes were kept.",
    'toast.reopen': "Reopen tabs",
    'toast.notClosed': "No tabs have closed yet",
    'toast.savedOpen': "Link saved. No tabs have closed yet.",
    'toast.savedOne': "Saved one link and closed 1 tab",
    'toast.savedMany': "Saved one link and closed {n} tabs",
    'toast.closedOne': "Closed 1 tab",
    'toast.closedMany': "Closed {n} tabs",
    'toast.collectedOne': "Stashed 1 tab",
    'toast.undoneOne': "Reopened 1 tab",
    'toast.restoredOne': "Restored 1 tab",
    'tabGroups.single': "1 tab",
    'btn.dedupOne': "Close 1 duplicate",
    'btn.closeUnpinned': "Close {n} unpinned tabs",
    'btn.closeUnpinnedOne': "Close 1 unpinned tab",
    'btn.stashN': "Stash {n} tabs",
    'btn.stashOne': "Stash 1 tab",
    'about.title':            'About Tabode',
    'about.version':          'Version {version}',
    'about.developer':        'Developer',
    'about.credits':          'Original author',
    'about.license':          'License',
  },

  'zh-CN': {
    // Greetings
    'greeting.morning':       '早上好',
    'greeting.afternoon':     '下午好',
    'greeting.evening':       '晚上好',

    // Time ago
    'time.justNow':           '刚刚',
    'time.minAgo':            '{n} 分钟前',
    'time.hrAgo':             '{n} 小时前',
    'time.hrsAgo':            '{n} 小时前',
    'time.yesterday':         '昨天',
    'time.daysAgo':           '{n} 天前',

    // Section headers
    'section.rightNow':       '当前',
    'section.openTabs':       '打开的标签页',
    'section.savedForLater':  '稍后查看',

    // Labels & badges
    'label.homepages':        '首页',
    'label.tabOpen':          '{n} 个标签页',
    'label.tabsOpen':         '{n} 个标签页',
    'label.duplicate':        '{n} 个重复',
    'label.duplicates':       '{n} 个重复',
    'label.domain':           '{n} 个站点',
    'label.domains':          '{n} 个站点',
    'label.item':             '{n} 项',
    'label.items':            '{n} 项',
    'label.openTabs':         '打开的标签页',

    // Buttons
    'btn.closeAll':           '关闭全部 {n} 个',
    'btn.closeAllPlural':     '关闭全部 {n} 个',
    'btn.closeDupe':          '关闭 {n} 个重复',
    'btn.closeDupePlural':    '关闭 {n} 个重复',
    'btn.closeExtras':        '关闭多余标签页',
    'btn.saveForLater':       '稍后查看',
    'btn.closeThisTab':       '关闭此标签页',
    'btn.dismiss':            '移除',
    'btn.archive':            '归档',

    // Empty states
    'empty.inboxZero':        '标签页清零，清爽如新。',
    'empty.youAreFree':       '自由了。',
    'empty.nothingSaved':     '暂无保存，活在当下。',
    'empty.noResults':        '无结果',
    'empty.zeroDomains':      '0 个域名',

    // Toast messages
    'toast.closedExtras':     '已关闭多余的 Tabode 标签页',
    'toast.tabClosed':        '标签页已关闭',
    'toast.savedForLater':    '已保存至稍后查看',
    'toast.failedToSave':     '保存失败',
    'toast.closedFrom':       '已关闭 {label} 的 {n} 个标签页',
    'toast.closedFromPlural': '已关闭 {label} 的 {n} 个标签页',
    'toast.closedDupes':      '已关闭重复标签页，各保留一个',
    'toast.allClosed':        '全部标签页已关闭，焕然一新。',

    // Dupe banner
    'banner.dupeText':        '你打开了 <strong>{n}</strong> 个 Tabode 标签页，只保留这一个？',

    // Overflow
    'overflow.more':          '还有 {n} 个',

    // Search
    'search.archivePlaceholder': '搜索已归档标签页…',

    // Smart titles
    'title.postBy':           '@{user} 的帖子',
    'title.issue':            '{repo} Issue #{n}',
    'title.pr':               '{repo} PR #{n}',
    'title.youtubeVideo':     'YouTube 视频',
    'title.redditPost':       'r/{sub} 帖子',
    'title.substack':         '{name} 的 Substack',
    'title.githubPages':      '{name} (GitHub Pages)',

    // Shortcuts
    'shortcuts.add':          '添加快捷方式',
    'shortcuts.up':           '上移',
    'shortcuts.down':         '下移',
    'shortcuts.orderFailed':  '收藏顺序保存失败',
    'shortcuts.edit':         '编辑',
    'shortcuts.delete':       '删除',
    'shortcuts.name':         '名称',
    'shortcuts.url':          '链接',
    'shortcuts.save':         '保存',
    'shortcuts.cancel':       '取消',
    'shortcuts.export':       '导出到 {filename}',
    'shortcuts.import':       '导入备份',
    'toast.exported':         '已导出到 Downloads/{filename}',
    'toast.imported':         '已导入 {n} 项',
    'toast.importedPlural':   '已导入 {n} 项',
    'toast.importFailed':     '导入失败：文件无效',
    'confirm.import':         '是否用导入的数据替换当前书签与稍后查看？收纳记录会追加，不会被替换。',

    // Tab Groups (OneTab)
    'collected.title':        '已收纳',
    'tabGroups.collectAll':   '全部收纳',
    'tabGroups.restoreAll':   '全部恢复',
    'tabGroups.delete':       '删除',
    'tabGroups.tabCount':     '{n} 个标签页',
    'tabGroups.empty':        '暂无收纳。',
    'toast.collected':        '已收纳 {n} 个标签页',
    'toast.restored':         '已恢复 {n} 个标签页',
    'toast.groupDeleted':     '已删除标签页组',
    'btn.undo':               '撤销',
    'toast.restorePartial':   '已恢复 {n} 个标签页；{failed} 个无法打开，仍保留在收纳中',
    'toast.undonePartial':    '已重新打开 {n} 个标签页；{failed} 个无法打开',
    'toast.openFailed':       '这个页面无法打开',
    'btn.closeAllShort':      '关闭 {n}',
    'btn.closeEverything':    '关闭全部',
    'btn.collect':            '收纳',
    'btn.dedupShort':         '去重 {n}',
    'label.tab':              '{n} 个标签页',
    'label.tabs':             '{n} 个标签页',
    'btn.dedupAll':           '关闭 {n} 个重复',
    'toast.undone':           '已重新打开 {n} 个标签页',
    'toast.undoExpired':      '没有可撤销的操作',
    'confirm.closeAll':       '关闭各窗口中未固定的 {n} 个标签页？30 秒内可重开链接，未保存的内容可能丢失。',

    // 搜索
    'search.trigger':         '搜索',
    'search.shortcut':        '搜索快捷键',
    'search.unassigned':      '未设置',
    'search.editShortcut':    '修改',
    'search.editHint':        '在 Chrome 中修改 Tabode 的快捷键',
    'search.placeholder':     '搜索打开的标签页、稍后查看和收纳',
    'search.placeholderAll':  '搜索标签页、稍后查看、收纳、书签和历史记录',
    'search.hint':            '输入标题或网址里的词。',
    'search.group.tabs':      '打开的标签页',
    'search.group.saved':     '稍后查看',
    'search.group.stash':     '已收纳',
    'search.group.bookmarks': '书签',
    'search.group.history':   '历史记录',
    'search.more':            '还有 {n} 条',
    'search.thisWindow':      '本窗口',
    'search.otherWindow':     '其他窗口',
    'search.inRecord':        '在“{name}”里',
    'search.today':           '今天 {time}',
    'search.yesterday':       '昨天 {time}',
    'search.actSwitch':       '切换过去',
    'search.actOpen':         '打开',
    'search.actShow':         '在右栏展开',
    'search.grantTitle':      '也搜索书签和历史记录',
    'search.grantText':       'Chrome 会请求“读取和更改”权限。Tabode 只在本机读取，不会修改或上传。',
    'search.grantBtn':        '开启',
    'search.grantFailed':     'Chrome 没有打开授权窗口（{reason}）。如果刚更新过 Tabode，请在 chrome://extensions 重新加载它，再点开启。',
    'search.grantedTitle':    '已开启书签和历史记录搜索',
    'search.grantedText':     '关闭后，Chrome 会收回这两项授权；需要时可以再开启。',
    'search.revokeBtn':       '关闭',
    'search.revokeFailed':    'Chrome 没有关闭（{reason}）。',
    'search.none':            '没有找到“{q}”',
    'search.noneHint':        '已搜索：{scope}。可以换个短一点的词，或者搜网站名。',
    'search.scopeBase':       '打开的标签页、稍后查看、已收纳',
    'search.scopeAll':        '打开的标签页、稍后查看、已收纳、书签、历史记录',
    'search.scopeLabel':      '范围：{scope}',
    'search.keySelect':       '选择',
    'search.keyOpen':         '打开',
    'search.keyClose':        '关闭',
    'theme.settings':         '设置',
    'theme.label':            '外观',
    'theme.system':           '跟随系统',
    'theme.light':            '浅色',
    'theme.dark':             '深色',
    'theme.done':             '完成',
    'empty.start': "打开几个网页，再回到这里。Tabode 会按站点帮你分组。",
    'about.privacy': "新标签页会展示此浏览器配置中各窗口的标签和已保存的链接。共享此窗口时，观看者也能看到这些内容。数据保存在本机，可自选是否搜索书签和历史记录。",
    'copy.close': "选择要关闭的标签页",
    'copy.save': "选择要保存到稍后查看的标签页",
    'copy.here': "当前窗口",
    'copy.other': "窗口 {n}",
    'copy.position': "第 {n} 个标签页",
    'copy.view': "转到标签页",
    'copy.checked': "刚刚查看",
    'copy.pinned': "已固定",
    'copy.closeOne': "仅关闭此页",
    'copy.saveOne': "保存并关闭",
    'copy.saveOnly': "仅保存链接",
    'copy.closeAll': "关闭全部 {n} 个未固定页",
    'copy.saveAll': "保存一条链接并关闭 {n} 页",
    'copy.warning': "撤销可重开网页，未保存的输入可能丢失。",
    'copy.changed': "标签页已变化，请重新选择。",
    'copy.none': "此网页已关闭或跳转。",
    'copy.cancel': "取消",
    'copy.error': "操作未完成，请检查打开的标签页。",
    'stash.remove': "从收纳中移除",
    'stash.deleted': "已移除 1 条收纳记录",
    'stash.deletedGroup': "已删除 1 组，共 1 页",
    'stash.deletedGroups': "已删除 1 组，共 {n} 页",
    'stash.undo': "撤销删除",
    'stash.back': "已放回收纳",
    'stash.error': "收纳更新失败，请重试。",
    'stash.conflict': "收纳组已变化，已保留最新内容。",
    'toast.reopen': "重新打开",
    'toast.notClosed': "尚未关闭标签页",
    'toast.savedOpen': "已保存链接，网页仍保持打开。",
    'toast.savedOne': "已保存一条链接并关闭 1 页",
    'toast.savedMany': "已保存一条链接并关闭 {n} 页",
    'toast.closedOne': "已关闭 1 个标签页",
    'toast.closedMany': "已关闭 {n} 个标签页",
    'toast.collectedOne': "已收纳 1 个标签页",
    'toast.undoneOne': "已重新打开 1 个标签页",
    'toast.restoredOne': "已恢复 1 个标签页",
    'tabGroups.single': "1 个标签页",
    'btn.dedupOne': "关闭 1 个重复",
    'btn.closeUnpinned': "关闭 {n} 个未固定标签页",
    'btn.closeUnpinnedOne': "关闭 1 个未固定标签页",
    'btn.stashN': "收纳 {n} 个标签页",
    'btn.stashOne': "收纳 1 个标签页",
    'about.title':            '关于 Tabode',
    'about.version':          '版本 {version}',
    'about.developer':        '开发者',
    'about.credits':          '原作致谢',
    'about.license':          '开源协议',
  },
};

// Detect locale from multiple sources (any zh-* variant maps to zh-CN)
function _detectLocale() {
  // 1. Chrome extension API (most reliable in extension context)
  try {
    const chromeLang = chrome.i18n.getUILanguage().toLowerCase();
    if (chromeLang.startsWith('zh')) return 'zh-CN';
  } catch { /* not in extension context */ }

  // 2. navigator.languages — full preference list (includes OS language)
  const langs = navigator.languages || [];
  for (const lang of langs) {
    if (lang.toLowerCase().startsWith('zh')) return 'zh-CN';
  }

  // 3. navigator.language — single primary language
  const primary = (navigator.language || '').toLowerCase();
  if (primary.startsWith('zh')) return 'zh-CN';

  return 'en';
}
const _currentLocale = _detectLocale();

/**
 * t(key, params)
 *
 * Look up a localized string by key. Supports {placeholder} interpolation.
 *   t('toast.closedFrom', { n: 3, label: 'GitHub' })
 *   → "Closed 3 tabs from GitHub"  (en)
 *   → "已关闭 GitHub 的 3 个标签页"  (zh-CN)
 */
function t(key, params) {
  const str = (I18N_LOCALES[_currentLocale] && I18N_LOCALES[_currentLocale][key])
           || I18N_LOCALES.en[key]
           || key;
  if (!params) return str;
  return str.replace(/\{(\w+)\}/g, (_, k) => params[k] !== undefined ? params[k] : `{${k}}`);
}

/**
 * tPlural(singularKey, pluralKey, n, params)
 *
 * Convenience for English singular/plural. Chinese doesn't need this
 * (same form for both), but it keeps the caller simple.
 */
function tPlural(singularKey, pluralKey, n, extraParams) {
  const key = (_currentLocale === 'en' && n === 1) ? singularKey : pluralKey;
  return t(key, { n, ...extraParams });
}

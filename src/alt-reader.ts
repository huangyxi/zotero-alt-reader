import type { Plugin } from './bootstrap';

type BuildContextMenuFunction = (menu: Element, showIcons: boolean) => Promise<void>;

export class AltReaderPlugin implements Plugin {
	private menuPatches = new Map<
		_ZoteroTypes.MainWindow,
		{ originalBuild: BuildContextMenuFunction; buildContextMenu: BuildContextMenuFunction }
	>();
	private originalPDFHandler: ReturnType<typeof Zotero.Prefs.get>;

	private MENU_ITEM_ID = 'zotero-alt-reader-open';
	private ATTR_LOCATE = 'zotero-locate';
	private PREF_PDF_HANDLER = 'fileHandler.pdf';

	public startup() {
		for (const window of Zotero.getMainWindows()) {
			this.addToMainWindow(window);
		}
	}

	public shutdown() {
		for (const window of this.menuPatches.keys()) {
			this.removeFromMainWindow(window);
		}
	}

	public onMainWindowLoad({ window }: { window: _ZoteroTypes.MainWindow }) {
		this.addToMainWindow(window);
	}

	public onMainWindowUnload({ window }: { window: _ZoteroTypes.MainWindow }) {
		this.removeFromMainWindow(window);
	}

	private addToMainWindow(window: _ZoteroTypes.MainWindow) {
		const Zotero_LocateMenu = window.Zotero_LocateMenu;
		if (!Zotero_LocateMenu || this.menuPatches.has(window)) return;

		const originalBuild = Zotero_LocateMenu.buildContextMenu;
		// Each window shares its item menu builder across all of its library tabs.
		const buildContextMenu: BuildContextMenuFunction = async (menu, showIcons) => {
			await originalBuild.call(Zotero_LocateMenu, menu, showIcons);
			if (this.menuPatches.get(window)?.buildContextMenu === buildContextMenu) {
				this.injectAltReaderMenuItem(window, menu, showIcons);
			}
		};
		this.menuPatches.set(window, { originalBuild, buildContextMenu });
		Zotero_LocateMenu.buildContextMenu = buildContextMenu;
	}

	private removeFromMainWindow(window: _ZoteroTypes.MainWindow) {
		const patch = this.menuPatches.get(window);
		if (!patch) return;

		const Zotero_LocateMenu = window.Zotero_LocateMenu;
		if (Zotero_LocateMenu?.buildContextMenu === patch.buildContextMenu) {
			Zotero_LocateMenu.buildContextMenu = patch.originalBuild;
		}
		this.menuPatches.delete(window);
		window.document.getElementById(this.MENU_ITEM_ID)?.remove();
	}

	private injectAltReaderMenuItem(window: _ZoteroTypes.MainWindow, menu: Element, showIcons: boolean) {
		if (menu.querySelector(`#${this.MENU_ITEM_ID}`)) return;

		const menuitem = window.document.createXULElement('menuitem');
		menuitem.id = this.MENU_ITEM_ID;
		menuitem.setAttribute(this.ATTR_LOCATE, 'true');
		if (showIcons) {
			menuitem.setAttribute('class', 'menuitem-iconic zotero-menuitem-attachments-pdf');
		}
		const currentHandler = this.originalPDFHandler ?? Zotero.Prefs.get(this.PREF_PDF_HANDLER) ?? '';
		menuitem.setAttribute('label', currentHandler === '' ? 'Open in System Viewer' : 'Open in Zotero Reader');
		menuitem.addEventListener('command', () => {
			const pane = window.ZoteroPane;
			void this.openInAlternativeReader(pane, pane.getSelectedItems());
		});
		const firstSeparator = menu.querySelector(`menuseparator[${this.ATTR_LOCATE}="true"]`);
		if (firstSeparator) {
			menu.insertBefore(menuitem, firstSeparator);
		} else {
			menu.insertBefore(menuitem, menu.firstChild);
		}
	}

	// Zotero's PDF handler preference is shared across windows.
	private openInAlternativeReader = Zotero.serial(async (pane: _ZoteroTypes.ZoteroPane, items: Zotero.Item[]) => {
		const attachmentIds = items.flatMap((item: Zotero.Item) =>
			item.isAttachment() ? [item.id] : item.getAttachments ? item.getAttachments() : [],
		);
		if (!attachmentIds.length) return;

		const pdfFileHandler = Zotero.Prefs.get(this.PREF_PDF_HANDLER) ?? '';
		this.originalPDFHandler = pdfFileHandler;
		try {
			Zotero.Prefs.set(this.PREF_PDF_HANDLER, pdfFileHandler === '' ? 'system' : '');
			for (const id of attachmentIds) {
				await pane.viewPDF(id, {});
			}
		} finally {
			this.originalPDFHandler = undefined;
			Zotero.Prefs.set(this.PREF_PDF_HANDLER, pdfFileHandler);
		}
	});
}

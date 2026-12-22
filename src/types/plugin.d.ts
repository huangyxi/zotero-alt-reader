/// <reference types="zotero-types/entries/mainWindow" />

declare const __PLUGIN_INSTANCE__: '__PLUGIN_INSTANCE__';

declare namespace _ZoteroTypes {
	namespace Utilities {
		interface Internal {
			// Override the type since the `zotero-types` package only declares an approximate type.
			/**
			 * Zotero queues calls to each wrapper one at a time, forwarding `this`
			 * and the arguments and returning a promise for each result.
			 */
			serial<This, Args extends unknown[], Result>(
				fn: (this: This, ...args: Args) => Result,
			): (this: This, ...args: Args) => Promise<Awaited<Result>>;
		}
	}

	interface MainWindow {
		Zotero_LocateMenu: {
			buildContextMenu: (menu: Element, showIcons: boolean) => Promise<void>;
		};
		ZoteroPane_Local: ZoteroPane;
	}
}

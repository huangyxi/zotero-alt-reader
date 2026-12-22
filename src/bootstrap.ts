type Params = Parameters<_ZoteroTypes.Plugins._observerFunction>[0];
type WindowParams = Params & { window: _ZoteroTypes.MainWindow };

// See Zotero's bootstrap dispatcher (_callMethod), which passes (params, reason) and awaits thenables:
// https://github.com/zotero/zotero/blob/main/chrome/content/zotero/xpcom/plugins.js
export interface Plugin {
	install?: (params: Params, reason: number) => Promise<void> | void;
	startup: (params: Params, reason: number) => Promise<void> | void;
	onMainWindowLoad?: (params: WindowParams, reason: number) => Promise<void> | void;
	onMainWindowUnload?: (params: WindowParams, reason: number) => Promise<void> | void;
	shutdown?: (params: Params, reason: number) => Promise<void> | void;
	uninstall?: (params: Params, reason: number) => Promise<void> | void;
}

export type PluginGlobal = typeof globalThis & {
	__PLUGIN_INSTANCE__?: Plugin;
};

function install(_params: Params, _reason: number) {}

async function startup(params: Params, reason: number) {
	Services.scriptloader.loadSubScript(params.rootURI + 'main.js');
	const plugin = (globalThis as PluginGlobal)[__PLUGIN_INSTANCE__];
	if (!plugin) {
		return;
	}
	await plugin.startup(params, reason);
}

async function onMainWindowLoad(params: WindowParams, reason: number) {
	const plugin = (globalThis as PluginGlobal)[__PLUGIN_INSTANCE__];
	if (!plugin) {
		return;
	}
	await plugin.onMainWindowLoad?.(params, reason);
}

async function onMainWindowUnload(params: WindowParams, reason: number) {
	const plugin = (globalThis as PluginGlobal)[__PLUGIN_INSTANCE__];
	if (!plugin) {
		return;
	}
	await plugin.onMainWindowUnload?.(params, reason);
}

async function shutdown(params: Params, reason: number) {
	const plugin = (globalThis as PluginGlobal)[__PLUGIN_INSTANCE__];
	if (!plugin) {
		return;
	}
	await plugin.shutdown?.(params, reason);
	delete (globalThis as PluginGlobal)[__PLUGIN_INSTANCE__];
}

function uninstall(_params: Params, _reason: number) {}

Object.assign(globalThis, {
	install,
	startup,
	onMainWindowLoad,
	onMainWindowUnload,
	shutdown,
	uninstall,
});

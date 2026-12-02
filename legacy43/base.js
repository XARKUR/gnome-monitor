// The legacy entry supplies settings while the extension is on the 43
// importer's call stack. All sampling, widgets and settings stay shared.
export class Extension {
    constructor(me, settings) {
        this.metadata = me.metadata;
        this.path = me.path;
        this.dir = me.dir;
        this.uuid = me.uuid;
        this._legacySettings = settings;
    }

    getSettings() {
        return this._legacySettings;
    }

    openPreferences() {
        imports.ui.main.extensionManager.openExtensionPrefs(this.uuid, '', {});
    }
}

export {Extension as ExtensionPreferences};
export const gettext = imports.gettext.domain('resource-monitor@system.local').gettext;

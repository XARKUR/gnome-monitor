const ExtensionUtils = imports.misc.extensionUtils;

function init() {
    ExtensionUtils.initTranslations();
}

function fillPreferencesWindow(window) {
    const me = ExtensionUtils.getCurrentExtension();
    const settings = ExtensionUtils.getSettings();
    // The 43 preferences host requires a visible page before returning.
    const loading = new imports.gi.Adw.PreferencesPage({title: me.metadata.name});
    window.add(loading);
    let open = true;
    window.connect('close-request', () => { open = false; return false; });
    import(me.dir.get_child('preferences.js').get_uri()).then(async ({default: Preferences}) => {
        if (open)
            await new Preferences(me, settings).fillPreferencesWindow(window, () => open);
        if (open)
            window.remove(loading);
    }).catch(error => {
        if (!open)
            return;
        const group = new imports.gi.Adw.PreferencesGroup({description: error.message});
        loading.add(group);
        logError(error, 'Failed to load Gnome Monitor preferences');
    });
}

// GNOME 43 calls these methods synchronously. Ignore a late import if the
// extension was disabled or re-enabled while its shared module was loading.
const ExtensionUtils = imports.misc.extensionUtils;

function init() {
    const me = ExtensionUtils.getCurrentExtension();
    ExtensionUtils.initTranslations();

    let generation = 0;
    let indicator;
    return {
        enable() {
            const request = ++generation;
            const settings = ExtensionUtils.getSettings();
            import(me.dir.get_child('monitor.js').get_uri()).then(({default: Monitor}) => {
                if (generation !== request)
                    return;
                indicator = new Monitor(me, settings);
                indicator.enable();
            }).catch(error => {
                if (generation === request) {
                    indicator?.disable();
                    indicator = null;
                    imports.ui.main.extensionManager.logExtensionError(me.uuid, error);
                }
            });
        },
        disable() {
            generation++;
            indicator?.disable();
            indicator = null;
        },
    };
}

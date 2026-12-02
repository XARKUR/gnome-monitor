"""Select GNOME 43's classic entry points while keeping the application logic in ESM."""
import json
from pathlib import Path
import shutil

WRAPPERS = Path(__file__).resolve().parent / 'legacy43'
SHELL_BASE = 'resource:///org/gnome/shell/extensions/extension.js'
PREFS_BASE = 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js'


def generate(destination):
    metadata = destination / 'metadata.json'
    info = json.loads(metadata.read_text())
    info['shell-version'] = ['43']
    metadata.write_text(json.dumps(info, ensure_ascii=False, indent=2) + '\n')

    # Mappings are intentionally limited to Shell's imports. The remainder
    # (including the hardware-discovery modules used by the installer) is ESM.
    for entry, shared in [('extension', 'monitor'), ('prefs', 'preferences')]:
        (destination / (entry + '.js')).rename(destination / (shared + '.js'))
        shutil.copyfile(WRAPPERS / (entry + '.js'), destination / (entry + '.js'))
    shutil.copyfile(WRAPPERS / 'base.js', destination / 'legacyBase.js')

    # The classic importer resolves a prefs/ directory before prefs.js.
    (destination / 'prefs').rename(destination / 'prefsWidgets')
    for name, uri, shim in [
        ('monitor.js', SHELL_BASE, './legacyBase.js'),
        ('services/refreshers.js', SHELL_BASE, '../legacyBase.js'),
        ('preferences.js', PREFS_BASE, './legacyBase.js'),
        ('prefsWidgets/helpers.js', PREFS_BASE, '../legacyBase.js'),
    ]:
        path = destination / name
        text = path.read_text().replace(uri, shim)
        if name == 'monitor.js':
            for symbol, location in [('Main', 'ui/main'), ('PanelMenu', 'ui/panelMenu'), ('Util', 'misc/util')]:
                text = text.replace(
                    f'import * as {symbol} from "resource:///org/gnome/shell/{location}.js";',
                    f'const {symbol} = imports.{location.replace("/", ".")};')
        if name == 'preferences.js':
            text = text.replace('"./prefs/', '"./prefsWidgets/')
        if 'resource:///org/gnome/' in text:
            raise ValueError('Unsupported legacy Shell import in ' + name)
        path.write_text(text)

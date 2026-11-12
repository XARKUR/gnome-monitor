"""Setup tests use simulated desktop state and temporary data directories."""
import contextlib
import copy
import io
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import project
import install_utils


class SetupTests(unittest.TestCase):
    def test_dry_run_never_queries_or_changes_user_settings(self):
        with patch.object(project, 'assert_target', return_value='48'), \
             patch('shutil.which', return_value='/fixture/tool'), \
             patch.object(project, 'read_shell_state', side_effect=AssertionError('desktop query')), \
             patch.object(project, 'install', side_effect=AssertionError('installation')), \
             contextlib.redirect_stdout(io.StringIO()):
            project.setup(dry_run=True)

    def exercise_setup(self, existing, fail=False):
        uuid = project.metadata()['uuid']
        upstream = 'Resource_Monitor@Ory0n'
        original = {'enabled-extensions': ['another-extension', upstream],
                    'disabled-extensions': [uuid] if existing else []}
        state = copy.deepcopy(original)
        def write(value):
            state.clear()
            state.update(copy.deepcopy(value))
        with tempfile.TemporaryDirectory() as temp:
            if existing:
                (Path(temp) / 'gnome-shell/extensions' / uuid).mkdir(parents=True)
            with patch.dict(os.environ, XDG_DATA_HOME=temp), \
                 patch.object(project, 'assert_target', return_value='48'), \
                 patch('shutil.which', return_value='/fixture/tool'), \
                 patch.object(project, 'read_shell_state', return_value=original), \
                 patch.object(install_utils, 'read_shell_state', return_value=original), \
                 patch.object(install_utils, 'write_shell_state', side_effect=write), \
                 patch.object(project, 'preset', side_effect=AssertionError('preferences reset')), \
                 patch.object(project, 'install', side_effect=RuntimeError('install failed') if fail else None), \
                 contextlib.redirect_stdout(io.StringIO()):
                if fail:
                    with self.assertRaisesRegex(RuntimeError, 'install failed'):
                        project.setup()
                else:
                    project.setup()
        return original, state

    def test_first_install_enables_monitor_and_disables_conflicting_upstream(self):
        original, state = self.exercise_setup(existing=False)
        self.assertIn(project.metadata()['uuid'], state['enabled-extensions'])
        self.assertIn('another-extension', state['enabled-extensions'])
        self.assertNotIn('Resource_Monitor@Ory0n', state['enabled-extensions'])
        self.assertIn('Resource_Monitor@Ory0n', state['disabled-extensions'])

    def test_update_preserves_disabled_state_and_upstream_choice(self):
        original, state = self.exercise_setup(existing=True)
        self.assertEqual(original, state)

    def test_failed_install_restores_original_extension_state(self):
        original, state = self.exercise_setup(existing=False, fail=True)
        self.assertEqual(original, state)

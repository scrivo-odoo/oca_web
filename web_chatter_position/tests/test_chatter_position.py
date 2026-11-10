# License LGPL-3.0 or later (http://www.gnu.org/licenses/lgpl).

from odoo.exceptions import AccessError, ValidationError
from odoo.tests import HttpCase, tagged
from odoo.tests.common import TransactionCase, new_test_user


class TestChatterPositionField(TransactionCase):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.user = new_test_user(cls.env, login="chatter_pos_user", groups="base.group_user")

    def test_default_is_auto(self):
        self.assertEqual(self.user.chatter_position, "auto")

    def test_user_sets_own_position(self):
        """A plain internal user can change the position on their own record."""
        for value in ("bottom", "sided", "auto"):
            self.user.with_user(self.user).write({"chatter_position": value})
            self.assertEqual(self.user.chatter_position, value)

    def test_user_cannot_set_other_users_position(self):
        other = new_test_user(self.env, login="chatter_pos_other", groups="base.group_user")
        with self.assertRaises(AccessError):
            other.with_user(self.user).write({"chatter_position": "bottom"})

    def test_unknown_position_is_rejected(self):
        with self.assertRaises((ValueError, ValidationError)):
            self.user.write({"chatter_position": "left"})

    def test_preferences_form_offers_the_field(self):
        view = self.env.ref("base.view_users_form_simple_modif")
        arch = self.env["res.users"].with_user(self.user).get_views(
            [(view.id, "form")]
        )["views"]["form"]["arch"]
        self.assertIn('name="chatter_position"', arch)


@tagged("post_install", "-at_install")
class TestChatterPositionClient(HttpCase):
    def _bootstrap_value(self, login):
        self.authenticate(login, login)
        html = self.url_open("/odoo").text
        marker = "odoo.web_chatter_position = "
        self.assertIn(marker, html)
        return html.split(marker, 1)[1].split(";", 1)[0].strip().strip('"')

    def test_client_receives_chosen_position(self):
        user = new_test_user(self.env, login="chatter_pos_web", groups="base.group_user")
        self.assertEqual(self._bootstrap_value(user.login), "auto")
        user.chatter_position = "bottom"
        self.assertEqual(self._bootstrap_value(user.login), "bottom")

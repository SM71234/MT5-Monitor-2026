import unittest

from connector.errors import AccountNotFound, InvalidCredentials
from connector.providers.mock import MockProvider
from connector.schemas import Credentials


class MockProviderTests(unittest.TestCase):
    def setUp(self):
        self.p = MockProvider()
        self.ok = Credentials(server="example.mt5.test", login=1002, password="test-only-not-a-credential")

    def test_invalid_credentials(self):
        with self.assertRaises(InvalidCredentials):
            self.p.test(Credentials(server="s", login=1, password="invalid"))

    def test_search_login_name_group(self):
        self.assertEqual(len(self.p.search(self.ok, "905672", "login").clients), 1)
        self.assertEqual(self.p.search(self.ok, "john", "name").clients[0].login, 905672)
        self.assertTrue(self.p.search(self.ok, "real\\pro", "group").clients)

    def test_client_not_found(self):
        with self.assertRaises(AccountNotFound):
            self.p.get_account(self.ok, 1)

    def test_zero_one_many_positions(self):
        self.assertEqual(len(self.p.get_positions(self.ok, 100782).positions), 0)
        self.assertEqual(len(self.p.get_positions(self.ok, 905790).positions), 1)
        many = self.p.get_positions(self.ok, 905672)
        self.assertGreater(len(many.positions), 1)
        sides = {p.direction for p in many.positions}
        self.assertIn("BUY", sides)
        self.assertIn("SELL", sides)
        self.assertTrue(any(p.sl is not None for p in many.positions))
        self.assertTrue(any(p.tp is not None for p in many.positions))


if __name__ == "__main__":
    unittest.main()

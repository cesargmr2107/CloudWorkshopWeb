"""Run the app locally with auto-reload. Not used in production.

Asks for the database connection string, unless
SQLAZURECONNSTR_DB_CONNECTION_STRING is already set. Leave it empty to use
sample items instead of a database.
"""
import os
from getpass import getpass
from types import SimpleNamespace
from unittest import mock

import pyodbc

from app import app

CONNECTION_VAR = "SQLAZURECONNSTR_DB_CONNECTION_STRING"

SAMPLE_ITEMS = [
    SimpleNamespace(id=1, description="See the northern lights", completed=False),
    SimpleNamespace(id=2, description="Learn to deploy to Azure", completed=True),
    SimpleNamespace(id=3, description="Visit Japan", completed=False),
]

if __name__ == "__main__":
    # Ask only if not already set. The auto-reload child process inherits the
    # answer, so it doesn't ask again.
    if CONNECTION_VAR not in os.environ:
        answer = getpass("ODBC connection string (hidden, Enter for sample data): ")
        os.environ[CONNECTION_VAR] = answer.strip() or "sample-data"

    if os.environ[CONNECTION_VAR] == "sample-data":
        connection = mock.MagicMock()
        connection.cursor.return_value.fetchall.return_value = SAMPLE_ITEMS
        pyodbc.connect = lambda *args, **kwargs: connection
        print("Using sample data.")

    app.config["ENVIRONMENT_LABEL"] = "Local"
    app.run(debug=True)

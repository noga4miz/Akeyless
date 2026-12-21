# Puts every check under the parent suite "1. Environment" in the unified Allure report
# (the UI stage uses "2. UI"). Harmless when allure is not active.
import allure
import pytest


@pytest.fixture(autouse=True)
def _allure_parent_suite():
    allure.dynamic.parent_suite("1. Environment")

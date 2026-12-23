"""Exercise the installed Firefox engine with native service-worker control."""
import os
import sys
from pathlib import Path
from shutil import which

from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.firefox.service import Service
from selenium.webdriver.support import expected_conditions as expect
from selenium.webdriver.support.ui import WebDriverWait


def check(binary, screenshot):
    options = webdriver.FirefoxOptions()
    options.add_argument("-headless")
    options.binary_location = binary
    options.page_load_strategy = "none"  # the worker may reload the outer page
    driver = os.environ.get("GECKODRIVER") or which("geckodriver")
    with webdriver.Firefox(service=Service(driver), options=options) as browser:
        try:
            browser.get("http://127.0.0.1:3988/")
            wait = WebDriverWait(browser, 100)
            wait.until(expect.frame_to_be_available_and_switch_to_it(
                (By.CSS_SELECTOR, "iframe[src*='app_']")
            ))
            wait.until(expect.text_to_be_present_in_element((By.ID, "heading"), "Tree 1 growth"))
            wait.until(expect.element_to_be_clickable((By.ID, "next_tree"))).click()
            wait.until(expect.text_to_be_present_in_element((By.ID, "heading"), "Tree 2 growth"))
            wait.until(lambda b: len(b.find_elements(By.CSS_SELECTOR, "#readings tbody tr")) == 7)
            color = browser.find_element(By.TAG_NAME, "body").value_of_css_property("background-color")
            assert color == "rgb(242, 242, 247)", color
        finally:
            Path(screenshot).parent.mkdir(parents=True, exist_ok=True)
            browser.save_screenshot(screenshot)


if __name__ == "__main__":
    check(*sys.argv[1:])

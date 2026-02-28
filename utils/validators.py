"""
TruthLens AI – Input Validators
"""

MAX_INPUT_LENGTH = 5000


def validate_input(text: str | None) -> tuple[bool, str, str]:
    """
    Validate user-provided text.

    Returns
    -------
    (is_valid, cleaned_text, error_message)
    """
    if text is None or not text.strip():
        return False, "", "Please enter some text to analyze."

    cleaned = text.strip()

    if len(cleaned) > MAX_INPUT_LENGTH:
        return False, "", f"Text is too long ({len(cleaned)} chars). Maximum is {MAX_INPUT_LENGTH}."

    return True, cleaned, ""

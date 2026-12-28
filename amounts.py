"""Finds the amounts in recipe text, so scale.js can cut or grow them. Marks look like {2}, or {an egg|the eggs} for words that only change when the size does."""
import re

ONE = r'(?:\d+(?: [½¼¾⅓⅔⅛⅜⅝⅞])?|[½¼¾⅓⅔⅛⅜⅝⅞])'
NUM = rf'(?<![\w/.]){ONE}(?: to {ONE})?(?![\w/.°])'
UNIT = r'(?= (?:cup|tablespoon|teaspoon|stick)s?\b)'
MARK = re.compile(r'\{([^|}]*)(?:\|[^}]*)?\}')


def plain(text):
    """The text as people read it, without marks."""
    return MARK.sub(r'\1', text)


def _mark(pattern, text):
    """Marks what the pattern finds, leaving marks already made by hand alone."""
    return ''.join(p if p.startswith('{') else re.sub(pattern, r'{\g<0>}', p) for p in re.split(r'(\{[^}]*\})', text))


def in_item(text):
    """An ingredient: the number it starts with, and any other cups, tablespoons, teaspoons or sticks."""
    return _mark(NUM + UNIT, re.sub('^' + NUM, r'{\g<0>}', text))


def in_step(text):
    return _mark(NUM + UNIT, text)


def in_yield(text):
    """Every number, except a serving's own size, such as (½ cup each)."""
    return ''.join(p if p.endswith('each)') else _mark(NUM, p) for p in re.split(r'(\([^)]*\))', text))

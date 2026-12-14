"""Truth tables in Python, the same parser and precedence as lib.js.

Precedence, tightest first: ~ then & then | then -> (right associative) then <->.
"""
import sys

VARIABLES = ('A', 'B', 'C', 'D')
SYMBOLS = {'\u00ac': '~', '\u2227': '&', '\u2228': '|', '\u2192': '->', '\u2194': '<->'}


def tokenize(text):
    source = str(text if text is not None else '')
    for symbol, plain in SYMBOLS.items():
        source = source.replace(symbol, plain)
    source = ''.join(source.split())
    if source == '':
        raise ValueError('INVALID_INPUT')
    tokens = []
    i = 0
    while i < len(source):
        rest = source[i:]
        if rest.startswith('<->'):
            tokens.append(('iff', None)); i += 3; continue
        if rest.startswith('->'):
            tokens.append(('implies', None)); i += 2; continue
        c = source[i]
        if c == '~':
            tokens.append(('not', None)); i += 1; continue
        if c == '&':
            tokens.append(('and', None)); i += 1; continue
        if c == '|':
            tokens.append(('or', None)); i += 1; continue
        if c == '(':
            tokens.append(('open', None)); i += 1; continue
        if c == ')':
            tokens.append(('close', None)); i += 1; continue
        upper = c.upper()
        if upper in VARIABLES:
            tokens.append(('var', upper)); i += 1; continue
        raise ValueError('INVALID_INPUT')
    return tokens


def parse(tokens):
    position = [0]

    def peek():
        return tokens[position[0]] if position[0] < len(tokens) else None

    def take():
        token = tokens[position[0]]
        position[0] += 1
        return token

    def parse_iff():
        left = parse_implies()
        while peek() and peek()[0] == 'iff':
            take()
            left = ('iff', left, parse_implies())
        return left

    def parse_implies():
        left = parse_or()
        if peek() and peek()[0] == 'implies':
            take()
            return ('implies', left, parse_implies())
        return left

    def parse_or():
        left = parse_and()
        while peek() and peek()[0] == 'or':
            take()
            left = ('or', left, parse_and())
        return left

    def parse_and():
        left = parse_unary()
        while peek() and peek()[0] == 'and':
            take()
            left = ('and', left, parse_unary())
        return left

    def parse_unary():
        if peek() and peek()[0] == 'not':
            take()
            return ('not', parse_unary())
        return parse_primary()

    def parse_primary():
        token = peek()
        if token is None:
            raise ValueError('INVALID_INPUT')
        if token[0] == 'open':
            take()
            inner = parse_iff()
            if not peek() or peek()[0] != 'close':
                raise ValueError('INVALID_INPUT')
            take()
            return inner
        if token[0] == 'var':
            take()
            return ('var', token[1])
        raise ValueError('INVALID_INPUT')

    tree = parse_iff()
    if position[0] != len(tokens):
        raise ValueError('INVALID_INPUT')
    return tree


def variables_of(node, found=None):
    out = found if found is not None else set()
    kind = node[0]
    if kind == 'var':
        out.add(node[1])
    elif kind == 'not':
        variables_of(node[1], out)
    else:
        variables_of(node[1], out)
        variables_of(node[2], out)
    return out


def evaluate(node, assignment):
    kind = node[0]
    if kind == 'var':
        return bool(assignment[node[1]])
    if kind == 'not':
        return not evaluate(node[1], assignment)
    left = evaluate(node[1], assignment)
    right = evaluate(node[2], assignment)
    if kind == 'and':
        return left and right
    if kind == 'or':
        return left or right
    if kind == 'implies':
        return (not left) or right
    if kind == 'iff':
        return left == right
    raise ValueError('INVALID_INPUT')


def truth_table(expression):
    tree = parse(tokenize(expression))
    names = [name for name in VARIABLES if name in variables_of(tree)]
    rows = []
    for counter in range(2 ** len(names)):
        assignment = {}
        for index, name in enumerate(names):
            bit = (counter >> (len(names) - 1 - index)) & 1
            assignment[name] = bit == 1
        rows.append(evaluate(tree, assignment))
    return names, rows


def equivalent(first, second):
    left_names, _ = truth_table(first)
    right_names, _ = truth_table(second)
    names = [name for name in VARIABLES if name in left_names or name in right_names]
    tree_left = parse(tokenize(first))
    tree_right = parse(tokenize(second))
    for counter in range(2 ** len(names)):
        assignment = {}
        for index, name in enumerate(names):
            assignment[name] = ((counter >> (len(names) - 1 - index)) & 1) == 1
        if evaluate(tree_left, assignment) != evaluate(tree_right, assignment):
            return names, [0]
    return names, [1]


def calculate(mode, args):
    if mode == 'table':
        if len(args) != 1:
            raise ValueError('INVALID_INPUT')
        names, rows = truth_table(args[0])
        return names, [1 if row else 0 for row in rows]
    if mode == 'equiv':
        if len(args) != 2:
            raise ValueError('INVALID_INPUT')
        return equivalent(args[0], args[1])
    raise ValueError('UNKNOWN_MODE')


def main(lines):
    for line in lines:
        parts = line.split()
        if not parts:
            continue
        mode, args = parts[0], parts[1:]
        try:
            names, values = calculate(mode, args)
            print('OK', *names, '|', *[str(value) for value in values])
        except ValueError as error:
            print('ERROR', error.args[0])


if __name__ == '__main__':
    main(sys.stdin.read().splitlines())

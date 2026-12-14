// Truth tables in Java, the same parser and precedence as lib.js.
// Precedence, tightest first: ~ then & then | then -> (right associative) then <->.
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.util.ArrayList;
import java.util.List;

public final class Logic {

    private static final String[] VARIABLES = {"A", "B", "C", "D"};

    private static final class InputError extends Exception {
        InputError(String code) {
            super(code);
        }
    }

    private static final class Token {
        final String type;
        final String name;

        Token(String type, String name) {
            this.type = type;
            this.name = name;
        }
    }

    private static final class Node {
        final String type;
        final String name;
        Node left;
        Node right;
        Node operand;

        Node(String type, String name) {
            this.type = type;
            this.name = name;
        }
    }

    private static List<Token> tokenize(String text) throws InputError {
        String source = text
                .replace("\u00ac", "~")
                .replace("\u2227", "&")
                .replace("\u2228", "|")
                .replace("\u2192", "->")
                .replace("\u2194", "<->")
                .replaceAll("\\s+", "");
        if (source.isEmpty()) {
            throw new InputError("INVALID_INPUT");
        }
        List<Token> tokens = new ArrayList<>();
        int i = 0;
        while (i < source.length()) {
            String rest = source.substring(i);
            if (rest.startsWith("<->")) {
                tokens.add(new Token("iff", ""));
                i += 3;
                continue;
            }
            if (rest.startsWith("->")) {
                tokens.add(new Token("implies", ""));
                i += 2;
                continue;
            }
            char c = source.charAt(i);
            if (c == '~') { tokens.add(new Token("not", "")); i += 1; continue; }
            if (c == '&') { tokens.add(new Token("and", "")); i += 1; continue; }
            if (c == '|') { tokens.add(new Token("or", "")); i += 1; continue; }
            if (c == '(') { tokens.add(new Token("open", "")); i += 1; continue; }
            if (c == ')') { tokens.add(new Token("close", "")); i += 1; continue; }
            String upper = String.valueOf(Character.toUpperCase(c));
            boolean isVariable = false;
            for (String name : VARIABLES) {
                if (name.equals(upper)) {
                    tokens.add(new Token("var", name));
                    isVariable = true;
                    break;
                }
            }
            if (!isVariable) {
                throw new InputError("INVALID_INPUT");
            }
            i += 1;
        }
        return tokens;
    }

    private static final class Parser {
        private final List<Token> tokens;
        private int position = 0;

        Parser(List<Token> tokens) {
            this.tokens = tokens;
        }

        private Token peek() {
            return position < tokens.size() ? tokens.get(position) : null;
        }

        private Token take() {
            return tokens.get(position++);
        }

        Node parseIff() throws InputError {
            Node left = parseImplies();
            while (peek() != null && peek().type.equals("iff")) {
                take();
                Node node = new Node("iff", "");
                node.left = left;
                node.right = parseImplies();
                left = node;
            }
            return left;
        }

        private Node parseImplies() throws InputError {
            Node left = parseOr();
            if (peek() != null && peek().type.equals("implies")) {
                take();
                Node node = new Node("implies", "");
                node.left = left;
                node.right = parseImplies();
                return node;
            }
            return left;
        }

        private Node parseOr() throws InputError {
            Node left = parseAnd();
            while (peek() != null && peek().type.equals("or")) {
                take();
                Node node = new Node("or", "");
                node.left = left;
                node.right = parseAnd();
                left = node;
            }
            return left;
        }

        private Node parseAnd() throws InputError {
            Node left = parseUnary();
            while (peek() != null && peek().type.equals("and")) {
                take();
                Node node = new Node("and", "");
                node.left = left;
                node.right = parseUnary();
                left = node;
            }
            return left;
        }

        private Node parseUnary() throws InputError {
            if (peek() != null && peek().type.equals("not")) {
                take();
                Node node = new Node("not", "");
                node.operand = parseUnary();
                return node;
            }
            return parsePrimary();
        }

        private Node parsePrimary() throws InputError {
            Token token = peek();
            if (token == null) {
                throw new InputError("INVALID_INPUT");
            }
            if (token.type.equals("open")) {
                take();
                Node inner = parseIff();
                if (peek() == null || !peek().type.equals("close")) {
                    throw new InputError("INVALID_INPUT");
                }
                take();
                return inner;
            }
            if (token.type.equals("var")) {
                take();
                return new Node("var", token.name);
            }
            throw new InputError("INVALID_INPUT");
        }
    }

    private static Node parseExpression(String text) throws InputError {
        Parser parser = new Parser(tokenize(text));
        Node tree = parser.parseIff();
        if (parser.position != parser.tokens.size()) {
            throw new InputError("INVALID_INPUT");
        }
        return tree;
    }

    private static void collectVariables(Node node, List<String> found) {
        if (node.type.equals("var")) {
            if (!found.contains(node.name)) {
                found.add(node.name);
            }
            return;
        }
        if (node.type.equals("not")) {
            collectVariables(node.operand, found);
            return;
        }
        collectVariables(node.left, found);
        collectVariables(node.right, found);
    }

    private static boolean evaluate(Node node, List<String> names, int counter) throws InputError {
        if (node.type.equals("var")) {
            int index = names.indexOf(node.name);
            if (index < 0) {
                return false;
            }
            int shift = names.size() - 1 - index;
            return ((counter >> shift) & 1) == 1;
        }
        if (node.type.equals("not")) {
            return !evaluate(node.operand, names, counter);
        }
        boolean left = evaluate(node.left, names, counter);
        boolean right = evaluate(node.right, names, counter);
        if (node.type.equals("and")) {
            return left && right;
        }
        if (node.type.equals("or")) {
            return left || right;
        }
        if (node.type.equals("implies")) {
            return !left || right;
        }
        if (node.type.equals("iff")) {
            return left == right;
        }
        throw new InputError("INVALID_INPUT");
    }

    private static List<String> ordered(List<String> found) {
        List<String> names = new ArrayList<>();
        for (String name : VARIABLES) {
            if (found.contains(name)) {
                names.add(name);
            }
        }
        return names;
    }

    public static void main(String[] args) throws IOException {
        BufferedReader reader = new BufferedReader(new InputStreamReader(System.in));
        StringBuilder output = new StringBuilder();
        String line;
        while ((line = reader.readLine()) != null) {
            String trimmed = line.trim();
            if (trimmed.isEmpty()) {
                continue;
            }
            String[] parts = trimmed.split("\\s+");
            String mode = parts[0];
            List<String> arguments = new ArrayList<>();
            for (int i = 1; i < parts.length; i++) {
                arguments.add(parts[i]);
            }
            try {
                List<String> names;
                List<Integer> values = new ArrayList<>();
                if (mode.equals("table")) {
                    if (arguments.size() != 1) {
                        throw new InputError("INVALID_INPUT");
                    }
                    Node tree = parseExpression(arguments.get(0));
                    List<String> found = new ArrayList<>();
                    collectVariables(tree, found);
                    names = ordered(found);
                    int total = 1 << names.size();
                    for (int counter = 0; counter < total; counter++) {
                        values.add(evaluate(tree, names, counter) ? 1 : 0);
                    }
                } else if (mode.equals("equiv")) {
                    if (arguments.size() != 2) {
                        throw new InputError("INVALID_INPUT");
                    }
                    Node left = parseExpression(arguments.get(0));
                    Node right = parseExpression(arguments.get(1));
                    List<String> found = new ArrayList<>();
                    collectVariables(left, found);
                    collectVariables(right, found);
                    names = ordered(found);
                    int total = 1 << names.size();
                    int equal = 1;
                    for (int counter = 0; counter < total; counter++) {
                        if (evaluate(left, names, counter) != evaluate(right, names, counter)) {
                            equal = 0;
                            break;
                        }
                    }
                    values.add(equal);
                } else {
                    throw new InputError("UNKNOWN_MODE");
                }
                output.append("OK");
                for (String name : names) {
                    output.append(' ').append(name);
                }
                output.append(" |");
                for (int value : values) {
                    output.append(' ').append(value);
                }
                output.append('\n');
            } catch (InputError error) {
                output.append("ERROR ").append(error.getMessage()).append('\n');
            }
        }
        System.out.print(output);
    }
}

// Truth tables in C++, the same parser and precedence as lib.js.
// Precedence, tightest first: ~ then & then | then -> (right associative) then <->.
#include <cstddef>
#include <iostream>
#include <memory>
#include <sstream>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

const std::vector<std::string> VARIABLES = {"A", "B", "C", "D"};

struct InputError : std::runtime_error {
    explicit InputError(const std::string& code) : std::runtime_error(code) {}
};

struct Token {
    std::string type;
    std::string name;
};

struct Node {
    std::string type;
    std::string name;
    std::shared_ptr<Node> left;
    std::shared_ptr<Node> right;
    std::shared_ptr<Node> operand;
};

using NodePtr = std::shared_ptr<Node>;

std::string replaceAll(std::string text, const std::string& from, const std::string& to) {
    std::size_t position = 0;
    while ((position = text.find(from, position)) != std::string::npos) {
        text.replace(position, from.size(), to);
        position += to.size();
    }
    return text;
}

std::vector<Token> tokenize(const std::string& text) {
    std::string source = text;
    source = replaceAll(source, "\xE2\x89\xA1", "=");
    source = replaceAll(source, "\xC2\xAC", "~");
    source = replaceAll(source, "\xE2\x88\xA7", "&");
    source = replaceAll(source, "\xE2\x88\xA8", "|");
    source = replaceAll(source, "\xE2\x86\x92", "->");
    source = replaceAll(source, "\xE2\x86\x94", "<->");
    std::string cleaned;
    for (char c : source) {
        if (c != ' ' && c != '\t' && c != '\r' && c != '\n') cleaned += c;
    }
    if (cleaned.empty()) throw InputError("INVALID_INPUT");
    std::vector<Token> tokens;
    std::size_t i = 0;
    while (i < cleaned.size()) {
        const std::string rest = cleaned.substr(i);
        if (rest.rfind("<->", 0) == 0) { tokens.push_back({"iff", ""}); i += 3; continue; }
        if (rest.rfind("->", 0) == 0) { tokens.push_back({"implies", ""}); i += 2; continue; }
        const char c = cleaned[i];
        if (c == '~') { tokens.push_back({"not", ""}); i += 1; continue; }
        if (c == '&') { tokens.push_back({"and", ""}); i += 1; continue; }
        if (c == '|') { tokens.push_back({"or", ""}); i += 1; continue; }
        if (c == '(') { tokens.push_back({"open", ""}); i += 1; continue; }
        if (c == ')') { tokens.push_back({"close", ""}); i += 1; continue; }
        const char upper = static_cast<char>(std::toupper(static_cast<unsigned char>(c)));
        bool isVariable = false;
        for (const std::string& name : VARIABLES) {
            if (name[0] == upper) { tokens.push_back({"var", name}); isVariable = true; break; }
        }
        if (!isVariable) throw InputError("INVALID_INPUT");
        i += 1;
    }
    return tokens;
}

struct Parser {
    std::vector<Token> tokens;
    std::size_t position = 0;

    const Token* peek() const { return position < tokens.size() ? &tokens[position] : nullptr; }
    Token take() { return tokens[position++]; }

    NodePtr parseIff() {
        NodePtr left = parseImplies();
        while (peek() && peek()->type == "iff") {
            take();
            auto node = std::make_shared<Node>();
            node->type = "iff";
            node->left = left;
            node->right = parseImplies();
            left = node;
        }
        return left;
    }

    NodePtr parseImplies() {
        NodePtr left = parseOr();
        if (peek() && peek()->type == "implies") {
            take();
            auto node = std::make_shared<Node>();
            node->type = "implies";
            node->left = left;
            node->right = parseImplies();
            return node;
        }
        return left;
    }

    NodePtr parseOr() {
        NodePtr left = parseAnd();
        while (peek() && peek()->type == "or") {
            take();
            auto node = std::make_shared<Node>();
            node->type = "or";
            node->left = left;
            node->right = parseAnd();
            left = node;
        }
        return left;
    }

    NodePtr parseAnd() {
        NodePtr left = parseUnary();
        while (peek() && peek()->type == "and") {
            take();
            auto node = std::make_shared<Node>();
            node->type = "and";
            node->left = left;
            node->right = parseUnary();
            left = node;
        }
        return left;
    }

    NodePtr parseUnary() {
        if (peek() && peek()->type == "not") {
            take();
            auto node = std::make_shared<Node>();
            node->type = "not";
            node->operand = parseUnary();
            return node;
        }
        return parsePrimary();
    }

    NodePtr parsePrimary() {
        const Token* token = peek();
        if (token == nullptr) throw InputError("INVALID_INPUT");
        if (token->type == "open") {
            take();
            NodePtr inner = parseIff();
            if (!peek() || peek()->type != "close") throw InputError("INVALID_INPUT");
            take();
            return inner;
        }
        if (token->type == "var") {
            const std::string name = token->name;
            take();
            auto node = std::make_shared<Node>();
            node->type = "var";
            node->name = name;
            return node;
        }
        throw InputError("INVALID_INPUT");
    }
};

NodePtr parseExpression(const std::string& text) {
    Parser parser{tokenize(text), 0};
    NodePtr tree = parser.parseIff();
    if (parser.position != parser.tokens.size()) throw InputError("INVALID_INPUT");
    return tree;
}

void collectVariables(const NodePtr& node, std::vector<std::string>& found) {
    if (node->type == "var") {
        for (const std::string& name : found) if (name == node->name) return;
        found.push_back(node->name);
        return;
    }
    if (node->type == "not") { collectVariables(node->operand, found); return; }
    collectVariables(node->left, found);
    collectVariables(node->right, found);
}

bool evaluate(const NodePtr& node, const std::vector<std::string>& names, int counter) {
    if (node->type == "var") {
        for (std::size_t index = 0; index < names.size(); ++index) {
            if (names[index] == node->name) {
                const int shift = static_cast<int>(names.size() - 1 - index);
                return ((counter >> shift) & 1) == 1;
            }
        }
        return false;
    }
    if (node->type == "not") return !evaluate(node->operand, names, counter);
    const bool left = evaluate(node->left, names, counter);
    const bool right = evaluate(node->right, names, counter);
    if (node->type == "and") return left && right;
    if (node->type == "or") return left || right;
    if (node->type == "implies") return !left || right;
    if (node->type == "iff") return left == right;
    throw InputError("INVALID_INPUT");
}

std::vector<std::string> orderedVariables(const NodePtr& tree) {
    std::vector<std::string> found;
    collectVariables(tree, found);
    std::vector<std::string> names;
    for (const std::string& name : VARIABLES) {
        for (const std::string& present : found) if (present == name) names.push_back(name);
    }
    return names;
}

}  // namespace

int main() {
    std::string line;
    while (std::getline(std::cin, line)) {
        std::istringstream stream(line);
        std::string mode;
        if (!(stream >> mode)) continue;
        std::vector<std::string> args;
        std::string token;
        while (stream >> token) args.push_back(token);
        try {
            std::vector<std::string> names;
            std::vector<int> values;
            if (mode == "table") {
                if (args.size() != 1) throw InputError("INVALID_INPUT");
                const NodePtr tree = parseExpression(args[0]);
                names = orderedVariables(tree);
                const int total = 1 << names.size();
                for (int counter = 0; counter < total; ++counter) {
                    values.push_back(evaluate(tree, names, counter) ? 1 : 0);
                }
            } else if (mode == "equiv") {
                if (args.size() != 2) throw InputError("INVALID_INPUT");
                const NodePtr left = parseExpression(args[0]);
                const NodePtr right = parseExpression(args[1]);
                std::vector<std::string> all = orderedVariables(left);
                for (const std::string& name : orderedVariables(right)) {
                    bool present = false;
                    for (const std::string& existing : all) if (existing == name) present = true;
                    if (!present) all.push_back(name);
                }
                names.clear();
                for (const std::string& name : VARIABLES) {
                    for (const std::string& present : all) if (present == name) names.push_back(name);
                }
                const int total = 1 << names.size();
                int equal = 1;
                for (int counter = 0; counter < total; ++counter) {
                    if (evaluate(left, names, counter) != evaluate(right, names, counter)) { equal = 0; break; }
                }
                values.push_back(equal);
            } else {
                throw InputError("UNKNOWN_MODE");
            }
            std::cout << "OK";
            for (const std::string& name : names) std::cout << ' ' << name;
            std::cout << " |";
            for (int value : values) std::cout << ' ' << value;
            std::cout << '\n';
        } catch (const InputError& error) {
            std::cout << "ERROR " << error.what() << '\n';
        }
    }
    return 0;
}

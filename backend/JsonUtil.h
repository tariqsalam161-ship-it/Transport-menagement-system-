#ifndef JSON_UTIL_H
#define JSON_UTIL_H

#include <cctype>
#include <iomanip>
#include <map>
#include <sstream>
#include <string>
#include <vector>

namespace JsonUtil {

inline std::string escapeJson(const std::string& input) {
    std::ostringstream ss;
    for (unsigned char c : input) {
        switch (c) {
            case '"': ss << "\\\""; break;
            case '\\': ss << "\\\\"; break;
            case '\b': ss << "\\b"; break;
            case '\f': ss << "\\f"; break;
            case '\n': ss << "\\n"; break;
            case '\r': ss << "\\r"; break;
            case '\t': ss << "\\t"; break;
            default:
                if (c < 0x20) {
                    ss << "\\u" << std::hex << std::setw(4) << std::setfill('0') << static_cast<int>(c);
                } else {
                    ss << static_cast<char>(c);
                }
        }
    }
    return ss.str();
}

inline std::string quote(const std::string& s) {
    return "\"" + escapeJson(s) + "\"";
}

inline std::string escapePipe(const std::string& input) {
    std::string out;
    out.reserve(input.size());
    for (char c : input) {
        if (c == '|') out += "\\p";
        else if (c == '\n') out += "\\n";
        else if (c == '\r') continue;
        else if (c == '\\') out += "\\\\";
        else out += c;
    }
    return out;
}

inline std::string unescapePipe(const std::string& input) {
    std::string out;
    out.reserve(input.size());
    for (size_t i = 0; i < input.size(); ++i) {
        if (input[i] == '\\' && i + 1 < input.size()) {
            char next = input[i + 1];
            if (next == 'p') { out += '|'; ++i; continue; }
            if (next == 'n') { out += '\n'; ++i; continue; }
            if (next == '\\') { out += '\\'; ++i; continue; }
        }
        out += input[i];
    }
    return out;
}

inline std::vector<std::string> splitPipeLine(const std::string& line) {
    std::vector<std::string> fields;
    std::string current;
    for (size_t i = 0; i < line.size(); ++i) {
        if (line[i] == '|') {
            fields.push_back(unescapePipe(current));
            current.clear();
        } else {
            current += line[i];
        }
    }
    fields.push_back(unescapePipe(current));
    return fields;
}

// Lightweight flat-plus-nested JSON object parser for API payloads
class MiniJsonParser {
public:
    static std::map<std::string, std::string> parseFlatObject(const std::string& json) {
        std::map<std::string, std::string> result;
        size_t pos = 0;
        skipWs(json, pos);
        if (pos >= json.size() || json[pos] != '{') return result;
        ++pos;

        while (pos < json.size()) {
            skipWs(json, pos);
            if (pos < json.size() && json[pos] == '}') break;
            if (pos < json.size() && json[pos] == ',') { ++pos; continue; }
            if (pos >= json.size() || json[pos] != '"') break;

            std::string key = parseString(json, pos);
            skipWs(json, pos);
            if (pos >= json.size() || json[pos] != ':') break;
            ++pos;
            skipWs(json, pos);

            if (pos >= json.size()) break;
            if (json[pos] == '"') {
                result[key] = parseString(json, pos);
            } else if (json[pos] == '{') {
                result[key] = parseBalanced(json, pos, '{', '}');
            } else if (json[pos] == '[') {
                result[key] = parseBalanced(json, pos, '[', ']');
            } else {
                size_t start = pos;
                while (pos < json.size() && json[pos] != ',' && json[pos] != '}' && !std::isspace(static_cast<unsigned char>(json[pos]))) {
                    ++pos;
                }
                result[key] = json.substr(start, pos - start);
            }
        }
        return result;
    }

private:
    static void skipWs(const std::string& s, size_t& pos) {
        while (pos < s.size() && std::isspace(static_cast<unsigned char>(s[pos]))) ++pos;
    }

    static std::string parseString(const std::string& s, size_t& pos) {
        std::string out;
        if (pos >= s.size() || s[pos] != '"') return out;
        ++pos;
        while (pos < s.size()) {
            char c = s[pos++];
            if (c == '"') break;
            if (c == '\\' && pos < s.size()) {
                char esc = s[pos++];
                switch (esc) {
                    case '"': out += '"'; break;
                    case '\\': out += '\\'; break;
                    case '/': out += '/'; break;
                    case 'b': out += '\b'; break;
                    case 'f': out += '\f'; break;
                    case 'n': out += '\n'; break;
                    case 'r': out += '\r'; break;
                    case 't': out += '\t'; break;
                    default: out += esc; break;
                }
            } else {
                out += c;
            }
        }
        return out;
    }

    static std::string parseBalanced(const std::string& s, size_t& pos, char openCh, char closeCh) {
        size_t start = pos;
        int depth = 0;
        bool inStr = false;
        while (pos < s.size()) {
            char c = s[pos++];
            if (c == '"' && (pos < 2 || s[pos - 2] != '\\')) {
                inStr = !inStr;
            } else if (!inStr) {
                if (c == openCh) ++depth;
                else if (c == closeCh) {
                    --depth;
                    if (depth == 0) break;
                }
            }
        }
        return s.substr(start, pos - start);
    }
};

}  // namespace JsonUtil

#endif

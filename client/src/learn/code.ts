export type CodeLine = { key: string | null; text: string };

const MARKER = /^\{([a-zA-Z0-9_-]+)\}/;

/** Lines may start with `{key}` so a trace frame can highlight them in every language. */
export function parseCode(source: string): CodeLine[] {
  return source
    .replace(/^\n+|\s+$/g, "")
    .split("\n")
    .map((raw) => {
      const match = raw.match(MARKER);
      return match ? { key: match[1], text: raw.slice(match[0].length) } : { key: null, text: raw };
    });
}

export type Token = { text: string; type: "kw" | "str" | "num" | "com" | "fn" | "plain" };

const KEYWORDS = new Set(
  (
    "def return if elif else while for in not and or True False None class import from " +
    "function const let var new null true false public private static int void boolean bool " +
    "char string String vector auto include using namespace std break continue do of len range " +
    "append pop push deque queue Queue ArrayDeque List ArrayList Map HashMap map set unordered_map"
  ).split(" "),
);

export function tokenize(line: string, language = "javascript"): Token[] {
  const hashComments = language === "python";
  const tokens: Token[] = [];
  const re = hashComments
    ? /(#.*$|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b\d+\b|[A-Za-z_][A-Za-z0-9_]*|\s+|.)/g
    : /(\/\/.*$|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b\d+\b|[A-Za-z_][A-Za-z0-9_]*|\s+|.)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line))) {
    const t = m[0];
    let type: Token["type"] = "plain";
    if ((hashComments && t.startsWith("#")) || (!hashComments && t.startsWith("//"))) type = "com";
    else if (t.startsWith('"') || t.startsWith("'")) type = "str";
    else if (/^\d+$/.test(t)) type = "num";
    else if (KEYWORDS.has(t)) type = "kw";
    else if (/^[A-Za-z_]/.test(t) && line.slice(m.index + t.length).trimStart().startsWith("(")) type = "fn";
    tokens.push({ text: t, type });
  }
  return tokens;
}

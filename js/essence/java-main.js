// Runs Terminal_game2_basic.java as it was written: its one main() is only prints, loops, sleeps and typed input, so each
// line of the original file is turned into the same line of JavaScript, in a generator that stops wherever Java would wait.
/** @returns a generator function of ($): $.out(line, text) prints; it yields [line, ms] to sleep and [line, 'next' | 'line'] to read. */
export function translate(java) {
  const lines = java.replace(/\r/g, '').split('\n'), from = lines.findIndex(l => l.includes('static void main')), to = lines.length - 1 - [...lines].reverse().findIndex(l => l.startsWith('}'));
  const js = lines.slice(from + 1, to).map((l, i) => {
    const n = from + 2 + i;
    return l
      .replace(/Scanner j = new Scanner\(System\.in\)/, 'let j')
      .replace(/\b(?:int|long|String|boolean) (?=\w+\s*(?:=|,|;))/g, 'let ')
      .replace(/System\.out\.println\(\)/g, `$.out(${n}, "\\n")`)
      .replace(/System\.out\.println\((.*)\);/g, `$.out(${n}, ($1) + "\\n");`)
      .replace(/System\.out\.print\(/g, `$.out(${n}, `)
      .replace(/Thread\.sleep\((.*)\);/g, `yield [${n}, $1];`)
      .replace(/j\.nextLine\(\)/g, `(yield [${n}, 'line'])`)
      .replace(/j\.next\(\)/g, `(yield [${n}, 'next'])`)
      .replace(/(\w+)\.matches\("\\\\d\+"\)/g, '/^\\d+$/.test($1)')
      .replace(/\.equals\(/g, ' === (')
      .replace(/Integer\.parseInt\(/g, '$.int(').replace(/String\.valueOf\(/g, 'String(')
      .replace(/= dif \/ stepsize/, '= Math.trunc(dif / stepsize)')
      .replace(/catch\s*\(InterruptedException (\w+)\)/, 'catch ($1)')
      .replace(/System\.exit\(0\);/g, 'return;');
  }).join('\n');
  return new Function('return function* ($) ' + js.slice(js.indexOf('{')))();
}
